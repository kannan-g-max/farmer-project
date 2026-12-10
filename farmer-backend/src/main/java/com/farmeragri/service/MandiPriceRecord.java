package com.farmeragri.service;

import java.math.BigDecimal;
import java.time.LocalDate;

public record MandiPriceRecord(
        String state,
        String district,
        String market,
        String commodity,
        String variety,
        String grade,
        LocalDate arrivalDate,
        BigDecimal minPriceQuintal,
        BigDecimal maxPriceQuintal,
        BigDecimal modalPriceQuintal) {
}