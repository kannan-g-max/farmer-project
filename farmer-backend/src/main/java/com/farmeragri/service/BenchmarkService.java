package com.farmeragri.service;

import com.farmeragri.dto.BenchmarkResponse;
import com.farmeragri.entity.CropCatalog;
import com.farmeragri.entity.MandiPriceDaily;
import com.farmeragri.repository.CropCatalogRepository;
import com.farmeragri.repository.MandiPriceDailyRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BenchmarkService {

    public static final String ATTRIBUTION = "Source: Agmarknet, Directorate of Marketing and Inspection, Ministry of Agriculture and Farmers Welfare, via data.gov.in (GODL-India)";
    private static final String DEFAULT_STATE = "Tamil Nadu";
    private static final BigDecimal QUINTAL_KG = BigDecimal.valueOf(100);

    private static final Map<String, String> DISTRICT_ALIASES = Map.ofEntries(
            Map.entry("trichy", "tiruchirappalli"),
            Map.entry("tiruchirapalli", "tiruchirappalli"),
            Map.entry("kanniyakumari", "kanyakumari"),
            Map.entry("villupuram", "viluppuram"),
            Map.entry("tuticorin", "thoothukkudi"),
            Map.entry("thoothukudi", "thoothukkudi"),
            Map.entry("nellai", "tirunelveli"),
            Map.entry("kancheepuram", "kanchipuram"),
            Map.entry("thiruvallur", "tiruvallur"),
            Map.entry("thiruvannamalai", "tiruvannamalai"),
            Map.entry("thiruvarur", "tiruvarur"),
            Map.entry("tirupur", "tiruppur"),
            Map.entry("thenilgiris", "nilgiris"),
            Map.entry("ooty", "nilgiris"),
            Map.entry("sivagangai", "sivaganga"),
            Map.entry("bengaluru", "bangalore"),
            Map.entry("mysuru", "mysore")
    );

    private final CropCatalogRepository cropRepository;
    private final MandiPriceDailyRepository priceRepository;

    public BenchmarkResponse getBenchmark(Long cropId, String district) {
        return getBenchmark(cropId, district, null, null, LocalDate.now(ZoneId.of("Asia/Kolkata")));
    }

    public BenchmarkResponse getBenchmark(Long cropId, String district, String state, String market) {
        return getBenchmark(cropId, district, state, market, LocalDate.now(ZoneId.of("Asia/Kolkata")));
    }

    BenchmarkResponse getBenchmark(Long cropId, String district, LocalDate today) {
        return getBenchmark(cropId, district, null, null, today);
    }

    BenchmarkResponse getBenchmark(Long cropId, String district, String state, String market, LocalDate today) {
        if (cropId == null || district == null || district.isBlank()) {
            return noData();
        }
        Optional<CropCatalog> cropOpt = cropRepository.findById(cropId)
                .filter(value -> Boolean.TRUE.equals(value.getActive()));
        if (cropOpt.isEmpty()) {
            return noData();
        }
        CropCatalog crop = cropOpt.get();
        List<String> commodityTerms = buildCommodityTerms(crop);
        if (commodityTerms.isEmpty()) {
            return noData();
        }

        String primaryCommodity = commodityTerms.get(0);
        String targetState = state != null && !state.isBlank() ? state.trim() : DEFAULT_STATE;
        String cleanDistrict = cleanDistrictInput(district);

        // 1. Fast exact path for today's district prices
        List<MandiPriceDaily> prices = priceRepository
                .findByStateIgnoreCaseAndDistrictIgnoreCaseAndCommodityIgnoreCaseAndArrivalDate(
                        targetState, cleanDistrict, primaryCommodity, today);
        if (market != null && !market.isBlank()) {
            prices = filterByMarket(prices, market);
        }
        if (!prices.isEmpty()) {
            return aggregate(prices, today, "TODAY");
        }

        // 2. Fast exact path for last 7 days in district
        LocalDate latestDistrictDate = priceRepository.findLatestDistrictDate(
                targetState, cleanDistrict, primaryCommodity, today.minusDays(7), today);
        if (latestDistrictDate != null) {
            prices = priceRepository.findByStateIgnoreCaseAndDistrictIgnoreCaseAndCommodityIgnoreCaseAndArrivalDate(
                    targetState, cleanDistrict, primaryCommodity, latestDistrictDate);
            if (market != null && !market.isBlank()) {
                prices = filterByMarket(prices, market);
            }
            if (!prices.isEmpty()) {
                return aggregate(prices, latestDistrictDate, "DISTRICT_LAST_7_DAYS");
            }
        }

        // 3. Flexible crop/alias/district/market matching on synchronized dataset
        List<MandiPriceDaily> allPrices = priceRepository.findAll();
        List<MandiPriceDaily> commodityMatches = allPrices.stream()
                .filter(row -> matchesCommodity(row.getCommodity(), commodityTerms))
                .toList();

        if (!commodityMatches.isEmpty()) {
            String normalizedDistrict = normalizeDistrict(cleanDistrict);

            if (market != null && !market.isBlank()) {
                String targetMarket = normalizeToken(market);
                List<MandiPriceDaily> marketMatches = commodityMatches.stream()
                        .filter(row -> normalizeToken(row.getMarket()).contains(targetMarket)
                                && normalizeDistrict(row.getDistrict()).equals(normalizedDistrict))
                        .toList();
                if (!marketMatches.isEmpty()) {
                    LocalDate latestDate = maxDate(marketMatches);
                    List<MandiPriceDaily> latestRows = rowsOnDate(marketMatches, latestDate);
                    String level = latestDate.equals(today) ? "TODAY" : "MARKET_LATEST_DATE";
                    return aggregate(latestRows, latestDate, level);
                }
                return noData();
            }

            List<MandiPriceDaily> districtMatches = commodityMatches.stream()
                    .filter(row -> normalizeDistrict(row.getDistrict()).equals(normalizedDistrict))
                    .filter(row -> state == null || state.isBlank()
                            || row.getState().equalsIgnoreCase(targetState))
                    .toList();
            if (!districtMatches.isEmpty()) {
                LocalDate latestDate = maxDate(districtMatches);
                List<MandiPriceDaily> latestRows = rowsOnDate(districtMatches, latestDate);
                String level = latestDate.equals(today)
                        ? "TODAY"
                        : !latestDate.isBefore(today.minusDays(7))
                        ? "DISTRICT_LAST_7_DAYS"
                        : "DISTRICT_LATEST_DATE";
                return aggregate(latestRows, latestDate, level);
            }
        }

        // 4. Fast exact path for state-wide latest date
        LocalDate latestStateDate = priceRepository.findLatestStateDate(targetState, primaryCommodity);
        if (latestStateDate != null) {
            prices = priceRepository.findByStateIgnoreCaseAndCommodityIgnoreCaseAndArrivalDate(
                    targetState, primaryCommodity, latestStateDate);
            if (!prices.isEmpty()) {
                return aggregate(prices, latestStateDate, "STATE_WIDE_LATEST_DATE");
            }
        }

        // 5. Flexible state-wide and national fallbacks
        if (!commodityMatches.isEmpty()) {
            List<MandiPriceDaily> stateMatches = commodityMatches.stream()
                    .filter(row -> row.getState().equalsIgnoreCase(targetState))
                    .toList();
            if (!stateMatches.isEmpty()) {
                LocalDate latestDate = maxDate(stateMatches);
                return aggregate(rowsOnDate(stateMatches, latestDate), latestDate, "STATE_WIDE_LATEST_DATE");
            }

            LocalDate latestDate = maxDate(commodityMatches);
            return aggregate(rowsOnDate(commodityMatches, latestDate), latestDate, "NATIONAL_LATEST_DATE");
        }

        return noData();
    }

    private List<String> buildCommodityTerms(CropCatalog crop) {
        Set<String> terms = new LinkedHashSet<>();
        if (crop.getAgmarknetCommodity() != null
                && !crop.getAgmarknetCommodity().isBlank()
                && !"UNMAPPED".equalsIgnoreCase(crop.getAgmarknetCommodity().trim())) {
            for (String token : crop.getAgmarknetCommodity().split(",")) {
                if (!token.isBlank()) {
                    terms.add(token.trim());
                }
            }
        }
        if (crop.getCommodityAliases() != null && !crop.getCommodityAliases().isBlank()) {
            for (String token : crop.getCommodityAliases().split(",")) {
                if (!token.isBlank()) {
                    terms.add(token.trim());
                }
            }
        }
        if (crop.getName() != null && !crop.getName().isBlank()) {
            terms.add(crop.getName().trim());
        }
        if (crop.getTamilName() != null && !crop.getTamilName().isBlank()) {
            terms.add(crop.getTamilName().trim());
        }
        return new ArrayList<>(terms);
    }

    private boolean matchesCommodity(String apiCommodity, List<String> terms) {
        if (apiCommodity == null || apiCommodity.isBlank()) {
            return false;
        }
        String lowerApi = apiCommodity.trim().toLowerCase(Locale.ROOT);
        String tokenApi = normalizeToken(apiCommodity);
        for (String term : terms) {
            String lowerTerm = term.toLowerCase(Locale.ROOT);
            String tokenTerm = normalizeToken(term);
            if (lowerApi.equals(lowerTerm) || tokenApi.equals(tokenTerm)) {
                return true;
            }
            if (lowerTerm.length() >= 4 && (lowerApi.startsWith(lowerTerm + "(")
                    || lowerApi.startsWith(lowerTerm + " ")
                    || containsWholeWord(lowerApi, lowerTerm))) {
                return true;
            }
        }
        return false;
    }

    private boolean containsWholeWord(String haystack, String needle) {
        int idx = haystack.indexOf(needle);
        while (idx >= 0) {
            boolean startOk = idx == 0 || !Character.isLetterOrDigit(haystack.charAt(idx - 1));
            int end = idx + needle.length();
            boolean endOk = end == haystack.length() || !Character.isLetterOrDigit(haystack.charAt(end));
            if (startOk && endOk) {
                return true;
            }
            idx = haystack.indexOf(needle, idx + 1);
        }
        return false;
    }

    private String cleanDistrictInput(String rawDistrict) {
        String trimmed = rawDistrict.trim();
        if (trimmed.contains(",")) {
            trimmed = trimmed.split(",", 2)[0].trim();
        }
        return trimmed.replaceAll("(?i)\\b(district|dt)\\.?$", "").trim();
    }

    private String normalizeDistrict(String raw) {
        String token = normalizeToken(cleanDistrictInput(raw));
        return DISTRICT_ALIASES.getOrDefault(token, token);
    }

    private String normalizeToken(String raw) {
        return raw == null ? "" : raw.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
    }

    private LocalDate maxDate(List<MandiPriceDaily> rows) {
        return rows.stream()
                .map(MandiPriceDaily::getArrivalDate)
                .max(Comparator.naturalOrder())
                .orElseThrow();
    }

    private List<MandiPriceDaily> rowsOnDate(List<MandiPriceDaily> rows, LocalDate date) {
        return rows.stream().filter(row -> date.equals(row.getArrivalDate())).toList();
    }

    private List<MandiPriceDaily> filterByMarket(List<MandiPriceDaily> rows, String market) {
        String normalizedMarket = normalizeToken(market);
        if (normalizedMarket.isBlank()) {
            return rows;
        }
        return rows.stream()
                .filter(row -> normalizeToken(row.getMarket()).contains(normalizedMarket))
                .toList();
    }

    private BenchmarkResponse aggregate(List<MandiPriceDaily> prices, LocalDate asOfDate, String level) {
        Map<MarketKey, List<MandiPriceDaily>> byMarket = prices.stream()
                .collect(Collectors.groupingBy(price -> new MarketKey(price.getDistrict(), price.getMarket())));
        List<BigDecimal> modalPerMarket = byMarket.values().stream()
                .map(rows -> average(rows.stream().map(MandiPriceDaily::getModalPriceQuintal).toList()))
                .toList();
        List<BigDecimal> minPerMarket = byMarket.values().stream()
                .map(rows -> average(rows.stream().map(MandiPriceDaily::getMinPriceQuintal).toList()))
                .toList();
        List<BigDecimal> maxPerMarket = byMarket.values().stream()
                .map(rows -> average(rows.stream().map(MandiPriceDaily::getMaxPriceQuintal).toList()))
                .toList();
        Set<String> markets = prices.stream().map(MandiPriceDaily::getMarket).collect(Collectors.toSet());
        String marketLabel;
        if ("STATE_WIDE_LATEST_DATE".equals(level)) {
            marketLabel = prices.get(0).getState() + " statewide average (" + markets.size() + " markets)";
        } else if ("NATIONAL_LATEST_DATE".equals(level)) {
            marketLabel = "Agmarknet average (" + markets.size() + " markets)";
        } else if (markets.size() == 1) {
            marketLabel = markets.iterator().next();
        } else {
            marketLabel = prices.get(0).getDistrict() + " average (" + markets.size() + " markets)";
        }
        return new BenchmarkResponse(toKg(average(modalPerMarket)), toKg(average(minPerMarket)),
                toKg(average(maxPerMarket)), asOfDate, level, marketLabel, ATTRIBUTION, false);
    }

    private BigDecimal average(List<BigDecimal> values) {
        return values.stream().reduce(BigDecimal.ZERO, BigDecimal::add)
                .divide(BigDecimal.valueOf(values.size()), 4, RoundingMode.HALF_UP);
    }

    private BigDecimal toKg(BigDecimal perQuintal) {
        return perQuintal.divide(QUINTAL_KG, 4, RoundingMode.HALF_UP);
    }

    private BenchmarkResponse noData() {
        return new BenchmarkResponse(null, null, null, null, "NO_DATA", null, ATTRIBUTION, true);
    }

    private record MarketKey(String district, String market) {
    }
}
