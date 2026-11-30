package com.farmeragri.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class MandiPriceRecordParserTest {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final MandiPriceRecordParser parser = new MandiPriceRecordParser();

    @Test
    void parsesStringPricesAndSlashDate() throws Exception {
        var record = objectMapper.readTree("""
                {"state":"Tamil Nadu","district":"Madurai","market":"Madurai",
                 "commodity":"Tomato","variety":"Hybrid","grade":"FAQ",
                 "arrival_date":"28/11/2026","min_price":"1200","max_price":"2800","modal_price":"2100"}
                """);

        var parsed = parser.parse(record).orElseThrow();

        assertEquals("Madurai", parsed.market());
        assertEquals(2100, parsed.modalPriceQuintal().intValueExact());
        assertEquals(2026, parsed.arrivalDate().getYear());
        assertEquals(11, parsed.arrivalDate().getMonthValue());
        assertEquals(28, parsed.arrivalDate().getDayOfMonth());
    }

    @Test
    void parsesNumericPricesAndIsoDate() throws Exception {
        var record = objectMapper.readTree("""
                {"state":"Tamil Nadu","district":"Salem","market":"Salem",
                 "commodity":"Onion","arrival_date":"2026-11-28",
                 "min_price":1000,"max_price":3000,"modal_price":2000}
                """);

        var parsed = parser.parse(record).orElseThrow();

        assertEquals(1000, parsed.minPriceQuintal().intValueExact());
        assertEquals("", parsed.variety());
    }

    @Test
    void rejectsMissingOrNonNumericPrices() throws Exception {
        var record = objectMapper.readTree("""
                {"state":"Tamil Nadu","district":"Salem","market":"Salem",
                 "commodity":"Onion","arrival_date":"2026-11-28",
                 "min_price":"N/A","max_price":"3000","modal_price":"2000"}
                """);

        assertTrue(parser.parse(record).isEmpty());
    }
}