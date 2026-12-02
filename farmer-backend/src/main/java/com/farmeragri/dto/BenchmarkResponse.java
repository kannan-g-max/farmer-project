package com.farmeragri.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record BenchmarkResponse(
        BigDecimal modalPerKg,
        BigDecimal minPerKg,
        BigDecimal maxPerKg,
        LocalDate asOfDate,
        String level,
        String market,
        String attribution,
        boolean noData) {
}