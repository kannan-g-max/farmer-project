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
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BenchmarkService {

    public static final String ATTRIBUTION = "Source: Agmarknet, Directorate of Marketing and Inspection, Ministry of Agriculture and Farmers Welfare, via data.gov.in (GODL-India)";
    private static final String STATE = "Tamil Nadu";
    private static final BigDecimal QUINTAL_KG = BigDecimal.valueOf(100);

    private final CropCatalogRepository cropRepository;
    private final MandiPriceDailyRepository priceRepository;

    public BenchmarkResponse getBenchmark(Long cropId, String district) {
        return getBenchmark(cropId, district, LocalDate.now(ZoneId.of("Asia/Kolkata")));
    }

    BenchmarkResponse getBenchmark(Long cropId, String district, LocalDate today) {
        Optional<CropCatalog> crop = cropRepository.findById(cropId)
                .filter(CropCatalog::getActive)
                .filter(value -> value.getAgmarknetCommodity() != null
                        && !value.getAgmarknetCommodity().isBlank()
                        && !"UNMAPPED".equalsIgnoreCase(value.getAgmarknetCommodity()));
        if (crop.isEmpty() || district == null || district.isBlank()) {
            return noData();
        }

        String commodity = crop.get().getAgmarknetCommodity();
        List<MandiPriceDaily> prices = priceRepository
                .findByStateIgnoreCaseAndDistrictIgnoreCaseAndCommodityIgnoreCaseAndArrivalDate(
                        STATE, district, commodity, today);
        if (!prices.isEmpty()) {
            return aggregate(prices, today, "TODAY");
        }

        LocalDate latestDistrictDate = priceRepository.findLatestDistrictDate(
                STATE, district, commodity, today.minusDays(7), today);
        if (latestDistrictDate != null) {
            prices = priceRepository.findByStateIgnoreCaseAndDistrictIgnoreCaseAndCommodityIgnoreCaseAndArrivalDate(
                    STATE, district, commodity, latestDistrictDate);
            if (!prices.isEmpty()) {
                return aggregate(prices, latestDistrictDate, "DISTRICT_LAST_7_DAYS");
            }
        }

        LocalDate latestStateDate = priceRepository.findLatestStateDate(STATE, commodity);
        if (latestStateDate != null) {
            prices = priceRepository.findByStateIgnoreCaseAndCommodityIgnoreCaseAndArrivalDate(
                    STATE, commodity, latestStateDate);
            if (!prices.isEmpty()) {
                return aggregate(prices, latestStateDate, "STATE_WIDE_LATEST_DATE");
            }
        }
        return noData();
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
        return new BenchmarkResponse(toKg(average(modalPerMarket)), toKg(average(minPerMarket)),
                toKg(average(maxPerMarket)), asOfDate, level, ATTRIBUTION);
    }

    private BigDecimal average(List<BigDecimal> values) {
        return values.stream().reduce(BigDecimal.ZERO, BigDecimal::add)
                .divide(BigDecimal.valueOf(values.size()), 4, RoundingMode.HALF_UP);
    }

    private BigDecimal toKg(BigDecimal perQuintal) {
        return perQuintal.divide(QUINTAL_KG, 4, RoundingMode.HALF_UP);
    }

    private BenchmarkResponse noData() {
        return new BenchmarkResponse(null, null, null, null, "NO_DATA", ATTRIBUTION);
    }

    private record MarketKey(String district, String market) {
    }
}