package com.farmeragri.service;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Component
public class MandiPriceRecordParser {

    private static final List<DateTimeFormatter> DATE_FORMATS = List.of(
            DateTimeFormatter.ISO_LOCAL_DATE,
            DateTimeFormatter.ofPattern("d/M/uuuu", Locale.ROOT),
            DateTimeFormatter.ofPattern("d-M-uuuu", Locale.ROOT),
            DateTimeFormatter.BASIC_ISO_DATE
    );

    public Optional<MandiPriceRecord> parse(JsonNode node) {
        BigDecimal minPrice = decimal(node.get("min_price"));
        BigDecimal maxPrice = decimal(node.get("max_price"));
        BigDecimal modalPrice = decimal(node.get("modal_price"));
        if (minPrice == null || maxPrice == null || modalPrice == null
                || minPrice.signum() < 0 || maxPrice.signum() < 0 || modalPrice.signum() < 0) {
            return Optional.empty();
        }

        String state = text(node, "state");
        String district = text(node, "district");
        String market = text(node, "market");
        String commodity = text(node, "commodity");
        LocalDate arrivalDate = parseDate(text(node, "arrival_date"));
        if (state.isBlank() || district.isBlank() || market.isBlank() || commodity.isBlank() || arrivalDate == null) {
            return Optional.empty();
        }

        return Optional.of(new MandiPriceRecord(
                state, district, market, commodity,
                text(node, "variety"), text(node, "grade"), arrivalDate,
                minPrice, maxPrice, modalPrice));
    }

    private BigDecimal decimal(JsonNode node) {
        if (node == null || node.isNull()) {
            return null;
        }
        String value = node.asText().trim().replace(",", "");
        if (value.isBlank()) {
            return null;
        }
        try {
            return new BigDecimal(value);
        } catch (NumberFormatException exception) {
            return null;
        }
    }

    private String text(JsonNode node, String field) {
        JsonNode value = node.get(field);
        return value == null || value.isNull() ? "" : value.asText().trim();
    }

    private LocalDate parseDate(String value) {
        for (DateTimeFormatter formatter : DATE_FORMATS) {
            try {
                return LocalDate.parse(value, formatter);
            } catch (DateTimeParseException ignored) {
            }
        }
        return null;
    }
}