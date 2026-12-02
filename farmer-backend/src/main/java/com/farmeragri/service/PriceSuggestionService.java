package com.farmeragri.service;

import com.farmeragri.dto.BenchmarkResponse;
import com.farmeragri.dto.PriceSuggestionResponse;
import com.farmeragri.entity.CropCatalog;
import com.farmeragri.entity.PriceSuggestionLog;
import com.farmeragri.exception.ApiException;
import com.farmeragri.repository.CropCatalogRepository;
import com.farmeragri.repository.PriceSuggestionLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PriceSuggestionService {

    private static final BigDecimal ZERO = BigDecimal.ZERO;
    private static final BigDecimal ONE = BigDecimal.ONE;

    private final BenchmarkService benchmarkService;
    private final CropCatalogRepository cropRepository;
    private final DemandSignalProvider demandSignalProvider;
    private final PriceSuggestionLogRepository logRepository;

    @Value("${pricing.max-spoilage-discount:0.10}")
    private BigDecimal maxSpoilageDiscount;

    @Value("${pricing.demand-cap:0.10}")
    private BigDecimal demandCap;

    public PriceSuggestionResponse suggest(Long cropId, String district,
                                           BigDecimal quantityKg, LocalDateTime listedAt) {
        return suggest(cropId, district, null, null, quantityKg, listedAt);
    }

    public PriceSuggestionResponse suggest(Long cropId, String district, String state, String market,
                                           BigDecimal quantityKg, LocalDateTime listedAt) {
        if (cropId == null || district == null || district.isBlank()) {
            return noData("Select a mapped crop and district to see a mandi benchmark.");
        }
        CropCatalog crop = cropRepository.findById(cropId)
                .filter(value -> Boolean.TRUE.equals(value.getActive()))
                .orElse(null);
        if (crop == null) {
            return noData("Crop mapping is unavailable; no price suggestion was calculated.");
        }

        BenchmarkResponse benchmark = (state == null && market == null)
                ? benchmarkService.getBenchmark(cropId, district)
                : benchmarkService.getBenchmark(cropId, district, state, market);
        if (benchmark.noData() || benchmark.modalPerKg() == null
                || benchmark.minPerKg() == null || benchmark.maxPerKg() == null) {
            return new PriceSuggestionResponse(null, null, null, null, null, null,
                    benchmark.asOfDate(), benchmark.level(), benchmark.market(), ZERO, ZERO,
                    List.of("No mandi benchmark is available for this crop and district."),
                    benchmark.attribution(), true, null);
        }

        BigDecimal maxDiscount = boundedFraction(maxSpoilageDiscount);
        BigDecimal demandLimit = boundedFraction(demandCap);
        BigDecimal rawDemand = demandSignalProvider.demandAdjustment(cropId, district, quantityKg);
        BigDecimal demandAdj = clamp(rawDemand == null ? ZERO : rawDemand, demandLimit.negate(), demandLimit);
        BigDecimal spoilageDiscount = calculateSpoilageDiscount(crop, listedAt, maxDiscount);
        BigDecimal floor = crop.getMinPricePerKg().max(benchmark.minPerKg());
        BigDecimal ceiling = benchmark.maxPerKg();
        List<String> reasons = new ArrayList<>();
        reasons.add("Based on the " + benchmark.level().toLowerCase().replace('_', ' ') + " mandi benchmark.");
        if (demandAdj.signum() != 0) {
            reasons.add("Demand adjustment is capped at " + demandLimit.multiply(BigDecimal.valueOf(100)).stripTrailingZeros().toPlainString() + "%.");
        }
        if (spoilageDiscount.signum() > 0) {
            reasons.add("A time-based shelf-life discount is applied.");
        } else {
            reasons.add("No spoilage discount is applied to a new listing.");
        }

        if (floor.compareTo(ceiling) > 0) {
            reasons.add("The crop minimum exceeds the available mandi ceiling; no valid suggestion can be calculated.");
            return new PriceSuggestionResponse(benchmark.modalPerKg(), benchmark.minPerKg(), benchmark.maxPerKg(),
                    null, floor, ceiling, benchmark.asOfDate(), benchmark.level(), benchmark.market(), demandAdj,
                    spoilageDiscount, reasons, benchmark.attribution(), false, null);
        }

        BigDecimal rawSuggested = benchmark.modalPerKg()
                .multiply(ONE.add(demandAdj))
                .multiply(ONE.subtract(spoilageDiscount));
        BigDecimal suggested = clamp(rawSuggested, floor, ceiling).setScale(4, RoundingMode.HALF_UP);
        if (suggested.compareTo(floor) == 0) {
            reasons.add("Price is near the minimum; consider storage instead of discounting.");
        }
        return new PriceSuggestionResponse(benchmark.modalPerKg(), benchmark.minPerKg(), benchmark.maxPerKg(),
            suggested, floor, ceiling, benchmark.asOfDate(), benchmark.level(), benchmark.market(), demandAdj,
            spoilageDiscount, reasons, benchmark.attribution(), false, null);
    }

    @Transactional
    public PriceSuggestionResponse suggestForFarmer(Long farmerId, Long cropId, String district,
                                                    BigDecimal quantityKg, LocalDateTime listedAt) {
        return suggestForFarmer(farmerId, cropId, district, null, null, quantityKg, listedAt);
    }

    @Transactional
    public PriceSuggestionResponse suggestForFarmer(Long farmerId, Long cropId, String district, String state,
                                                    String market, BigDecimal quantityKg, LocalDateTime listedAt) {
        PriceSuggestionResponse suggestion = suggest(cropId, district, state, market, quantityKg, listedAt);
        if (suggestion.noData()) {
            return suggestion;
        }
        // Repeated requests while the farmer is typing reuse the same unlinked log
        // instead of leaving orphaned audit rows behind.
        PriceSuggestionLog log = logRepository
                .findTopByFarmerIdAndCropIdAndDistrictIgnoreCaseAndListingIdIsNullAndCreatedAtAfterOrderByCreatedAtDesc(
                        farmerId, cropId, district, LocalDateTime.now().minusMinutes(30))
                .filter(entry -> sameContext(entry.getState(), state) && sameContext(entry.getMarket(), market))
                .orElseGet(PriceSuggestionLog::new);
        if (log.getId() == null) {
            log.setFarmerId(farmerId);
            log.setCropId(cropId);
            log.setDistrict(district);
            log.setState(trimToNull(state));
            log.setMarket(trimToNull(market));
        }
        log.setBenchmarkPerKg(suggestion.modalPerKg());
        log.setSuggestedPerKg(suggestion.suggestedPerKg());
        log.setAsOfDate(suggestion.asOfDate());
        return suggestion.withSuggestionId(logRepository.save(log).getId());
    }

    @Transactional
    public void linkListingPrice(Long suggestionId, Long farmerId, Long listingId, Long cropId,
                                 String district, BigDecimal quantityKg, BigDecimal chosenPricePerKg) {
        linkListingPriceInternal(suggestionId, farmerId, listingId, cropId, district, null, null,
                quantityKg, chosenPricePerKg);
    }

    @Transactional
    public void linkListingPrice(Long suggestionId, Long farmerId, Long listingId, Long cropId,
                                 String district, String state, String market,
                                 BigDecimal quantityKg, BigDecimal chosenPricePerKg) {
        linkListingPriceInternal(suggestionId, farmerId, listingId, cropId, district, state, market,
                quantityKg, chosenPricePerKg);
    }

    private void linkListingPriceInternal(Long suggestionId, Long farmerId, Long listingId, Long cropId,
                                          String district, String state, String market,
                                          BigDecimal quantityKg, BigDecimal chosenPricePerKg) {
        String safeDistrict = hasText(district) ? district.trim() : "Unknown";
        PriceSuggestionLog log = null;
        if (suggestionId != null) {
            log = logRepository.findByIdAndFarmerIdAndListingIdIsNull(suggestionId, farmerId)
                    .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Price suggestion is invalid or already used"));
            if (!log.getCropId().equals(cropId)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Price suggestion does not match the selected crop");
            }
            requireMatchingContext(log.getDistrict(), district, "district");
            requireMatchingContext(log.getState(), state, "state");
            requireMatchingContext(log.getMarket(), market, "market");
        }
        if (log == null) {
            log = new PriceSuggestionLog();
            log.setFarmerId(farmerId);
            log.setCropId(cropId);
            log.setDistrict(safeDistrict);
            log.setState(trimToNull(state));
            log.setMarket(trimToNull(market));
            PriceSuggestionResponse current = suggest(cropId, safeDistrict, state, market,
                    quantityKg, LocalDateTime.now());
            if (!current.noData()) {
                log.setBenchmarkPerKg(current.modalPerKg());
                log.setSuggestedPerKg(current.suggestedPerKg());
                log.setAsOfDate(current.asOfDate());
            }
        }
        log.setListingId(listingId);
        log.setFarmerPricePerKg(chosenPricePerKg);
        logRepository.save(log);
    }

    private void requireMatchingContext(String savedValue, String submittedValue, String label) {
        if (hasText(savedValue) && hasText(submittedValue)
                && !savedValue.trim().equalsIgnoreCase(submittedValue.trim())) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Price suggestion does not match the selected " + label);
        }
    }

    private BigDecimal calculateSpoilageDiscount(CropCatalog crop, LocalDateTime listedAt, BigDecimal cap) {
        if (listedAt == null || crop.getShelfLifeHours() == null || crop.getShelfLifeHours() <= 0 || cap.signum() <= 0) {
            return ZERO;
        }
        long elapsedSeconds = Math.max(0, Duration.between(listedAt, LocalDateTime.now()).getSeconds());
        BigDecimal elapsedHours = BigDecimal.valueOf(elapsedSeconds).divide(BigDecimal.valueOf(3600), 8, RoundingMode.HALF_UP);
        BigDecimal proportional = cap.multiply(elapsedHours)
                .divide(BigDecimal.valueOf(crop.getShelfLifeHours()), 8, RoundingMode.HALF_UP);
        return clamp(proportional, ZERO, cap);
    }

    private BigDecimal positiveOrZero(BigDecimal value) {
        return value == null || value.signum() < 0 ? ZERO : value;
    }

    private BigDecimal boundedFraction(BigDecimal value) {
        return clamp(positiveOrZero(value), ZERO, ONE);
    }

    private BigDecimal clamp(BigDecimal value, BigDecimal lower, BigDecimal upper) {
        if (value.compareTo(lower) < 0) return lower;
        if (value.compareTo(upper) > 0) return upper;
        return value;
    }

    private boolean sameContext(String savedValue, String submittedValue) {
        if (!hasText(savedValue) && !hasText(submittedValue)) {
            return true;
        }
        return hasText(savedValue) && hasText(submittedValue)
                && savedValue.trim().equalsIgnoreCase(submittedValue.trim());
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private String trimToNull(String value) {
        return hasText(value) ? value.trim() : null;
    }

    private PriceSuggestionResponse noData(String reason) {
        return new PriceSuggestionResponse(null, null, null, null, null, null, null,
            "NO_DATA", null, ZERO, ZERO, List.of(reason), BenchmarkService.ATTRIBUTION, true, null);
    }
}