package com.farmeragri.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record PriceSuggestionResponse(
        BigDecimal modalPerKg,
        BigDecimal minPerKg,
        BigDecimal maxPerKg,
        BigDecimal suggestedPerKg,
        BigDecimal floorPerKg,
        BigDecimal ceilingPerKg,
        LocalDate asOfDate,
        String benchmarkLevel,
        String market,
        BigDecimal demandAdjPct,
        BigDecimal spoilageDiscPct,
        List<String> reasons,
        String attribution,
        boolean noData,
        Long suggestionId) {

    public PriceSuggestionResponse withSuggestionId(Long id) {
        return new PriceSuggestionResponse(modalPerKg, minPerKg, maxPerKg, suggestedPerKg,
            floorPerKg, ceilingPerKg, asOfDate, benchmarkLevel, market, demandAdjPct,
            spoilageDiscPct, reasons, attribution, noData, id);
    }
}