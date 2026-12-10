package com.farmeragri.service;

import com.farmeragri.entity.CropCatalog;
import com.farmeragri.entity.MandiPriceDaily;
import com.farmeragri.repository.CropCatalogRepository;
import com.farmeragri.repository.MandiPriceDailyRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BenchmarkServiceTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 11, 28);

    @Mock
    private CropCatalogRepository cropRepository;

    @Mock
    private MandiPriceDailyRepository priceRepository;

    private BenchmarkService benchmarkService;

    @BeforeEach
    void setUp() {
        benchmarkService = new BenchmarkService(cropRepository, priceRepository);
        CropCatalog crop = new CropCatalog();
        crop.setId(1L);
        crop.setName("Tomato");
        crop.setAgmarknetCommodity("Tomato");
        crop.setActive(true);
        when(cropRepository.findById(1L)).thenReturn(Optional.of(crop));
    }

    @Test
    void usesTodayDistrictPricesAndConvertsQuintalToKg() {
        when(priceRepository.findByStateIgnoreCaseAndDistrictIgnoreCaseAndCommodityIgnoreCaseAndArrivalDate(
                "Tamil Nadu", "Madurai", "Tomato", TODAY)).thenReturn(List.of(
                price("Market A", "3000", "1000", "5000"),
                price("Market A", "5000", "3000", "7000"),
                price("Market B", "4000", "2000", "8000")));

        var result = benchmarkService.getBenchmark(1L, "Madurai", TODAY);

        assertEquals("TODAY", result.level());
        assertEquals(new BigDecimal("40.0000"), result.modalPerKg());
        assertEquals(new BigDecimal("20.0000"), result.minPerKg());
        assertEquals(new BigDecimal("70.0000"), result.maxPerKg());
        assertEquals(TODAY, result.asOfDate());
    }

    @Test
    void fallsBackToLatestDistrictPriceWithinSevenDays() {
        LocalDate asOfDate = TODAY.minusDays(3);
        when(priceRepository.findByStateIgnoreCaseAndDistrictIgnoreCaseAndCommodityIgnoreCaseAndArrivalDate(
                "Tamil Nadu", "Madurai", "Tomato", TODAY)).thenReturn(List.of());
        when(priceRepository.findLatestDistrictDate("Tamil Nadu", "Madurai", "Tomato", TODAY.minusDays(7), TODAY))
                .thenReturn(asOfDate);
        when(priceRepository.findByStateIgnoreCaseAndDistrictIgnoreCaseAndCommodityIgnoreCaseAndArrivalDate(
                "Tamil Nadu", "Madurai", "Tomato", asOfDate)).thenReturn(List.of(price("Market A", "2500", "2000", "3000")));

        var result = benchmarkService.getBenchmark(1L, "Madurai", TODAY);

        assertEquals("DISTRICT_LAST_7_DAYS", result.level());
        assertEquals(asOfDate, result.asOfDate());
        verify(priceRepository, never()).findLatestStateDate("Tamil Nadu", "Tomato");
    }

    @Test
    void fallsBackToLatestStateDateWhenDistrictHasNoRecentData() {
        LocalDate latestStateDate = TODAY.minusDays(12);
        when(priceRepository.findByStateIgnoreCaseAndDistrictIgnoreCaseAndCommodityIgnoreCaseAndArrivalDate(
                "Tamil Nadu", "Madurai", "Tomato", TODAY)).thenReturn(List.of());
        when(priceRepository.findLatestDistrictDate("Tamil Nadu", "Madurai", "Tomato", TODAY.minusDays(7), TODAY))
                .thenReturn(null);
        when(priceRepository.findLatestStateDate("Tamil Nadu", "Tomato")).thenReturn(latestStateDate);
        when(priceRepository.findByStateIgnoreCaseAndCommodityIgnoreCaseAndArrivalDate(
                "Tamil Nadu", "Tomato", latestStateDate)).thenReturn(List.of(price("Market C", "1000", "500", "1500")));

        var result = benchmarkService.getBenchmark(1L, "Madurai", TODAY);

        assertEquals("STATE_WIDE_LATEST_DATE", result.level());
        assertEquals(new BigDecimal("10.0000"), result.modalPerKg());
        assertEquals(latestStateDate, result.asOfDate());
    }

    @Test
    void returnsNoDataWithoutInventingValues() {
        when(priceRepository.findByStateIgnoreCaseAndDistrictIgnoreCaseAndCommodityIgnoreCaseAndArrivalDate(
                "Tamil Nadu", "Madurai", "Tomato", TODAY)).thenReturn(List.of());
        when(priceRepository.findLatestDistrictDate("Tamil Nadu", "Madurai", "Tomato", TODAY.minusDays(7), TODAY))
                .thenReturn(null);
        when(priceRepository.findLatestStateDate("Tamil Nadu", "Tomato")).thenReturn(null);

        var result = benchmarkService.getBenchmark(1L, "Madurai", TODAY);

        assertEquals("NO_DATA", result.level());
        assertNull(result.modalPerKg());
        assertNull(result.asOfDate());
    }

    private MandiPriceDaily price(String market, String modal, String min, String max) {
        MandiPriceDaily price = new MandiPriceDaily();
        price.setState("Tamil Nadu");
        price.setDistrict("Madurai");
        price.setMarket(market);
        price.setCommodity("Tomato");
        price.setArrivalDate(TODAY);
        price.setModalPriceQuintal(new BigDecimal(modal));
        price.setMinPriceQuintal(new BigDecimal(min));
        price.setMaxPriceQuintal(new BigDecimal(max));
        return price;
    }
}