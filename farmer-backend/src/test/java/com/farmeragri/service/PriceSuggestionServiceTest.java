package com.farmeragri.service;

import com.farmeragri.dto.BenchmarkResponse;
import com.farmeragri.entity.CropCatalog;
import com.farmeragri.entity.PriceSuggestionLog;
import com.farmeragri.repository.CropCatalogRepository;
import com.farmeragri.repository.PriceSuggestionLogRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PriceSuggestionServiceTest {

    @Mock private BenchmarkService benchmarkService;
    @Mock private CropCatalogRepository cropRepository;
    @Mock private DemandSignalProvider demandSignalProvider;
    @Mock private PriceSuggestionLogRepository logRepository;

    private PriceSuggestionService service;

    @BeforeEach
    void setUp() {
        service = new PriceSuggestionService(benchmarkService, cropRepository, demandSignalProvider, logRepository);
        ReflectionTestUtils.setField(service, "maxSpoilageDiscount", new BigDecimal("0.10"));
        ReflectionTestUtils.setField(service, "demandCap", new BigDecimal("0.10"));
    }

    private void stubDefaultCrop() {
        when(cropRepository.findById(1L)).thenReturn(Optional.of(crop("5.00", 24)));
    }

    @Test
    void returnsNeutralNoDataWhenBenchmarkIsUnavailable() {
        stubDefaultCrop();
        when(benchmarkService.getBenchmark(1L, "Madurai")).thenReturn(
                new BenchmarkResponse(null, null, null, null, "NO_DATA", null,
                        BenchmarkService.ATTRIBUTION, true));

        var result = service.suggest(1L, "Madurai", new BigDecimal("10"), LocalDateTime.now());

        assertTrue(result.noData());
        assertNull(result.suggestedPerKg());
        assertEquals(BenchmarkService.ATTRIBUTION, result.attribution());
    }

    @Test
    void clampsSuggestionAtCropAndMandiFloor() {
        stubDefaultCrop();
        when(benchmarkService.getBenchmark(1L, "Madurai")).thenReturn(benchmark("3.00", "2.00", "20.00"));

        var result = service.suggest(1L, "Madurai", new BigDecimal("10"), LocalDateTime.now());

        assertNumericEquals("5.00", result.floorPerKg());
        assertNumericEquals("5.0000", result.suggestedPerKg());
        assertTrue(result.reasons().contains("Price is near the minimum; consider storage instead of discounting."));
    }

    @Test
    void clampsSuggestionAtMandiCeilingAndDemandCap() {
        stubDefaultCrop();
        when(benchmarkService.getBenchmark(1L, "Madurai")).thenReturn(benchmark("20.00", "3.00", "10.00"));
        when(demandSignalProvider.demandAdjustment(1L, "Madurai", new BigDecimal("10")))
                .thenReturn(new BigDecimal("0.25"));

        var result = service.suggest(1L, "Madurai", new BigDecimal("10"), LocalDateTime.now());

        assertNumericEquals("0.10", result.demandAdjPct());
        assertNumericEquals("10.0000", result.suggestedPerKg());
    }

    @Test
    void reportsBenchmarkDataButNoSuggestionWhenCropFloorExceedsMandiCeiling() {
        when(cropRepository.findById(2L)).thenReturn(Optional.of(crop("40.00", 24)));
        when(benchmarkService.getBenchmark(2L, "Madurai")).thenReturn(benchmark("20.00", "5.00", "30.00"));

        var result = service.suggest(2L, "Madurai", new BigDecimal("10"), LocalDateTime.now());

        assertFalse(result.noData());
        assertNull(result.suggestedPerKg());
        assertNumericEquals("40.00", result.floorPerKg());
        assertNumericEquals("30.00", result.ceilingPerKg());
    }

    @Test
    void spoilageDiscountIncreasesWithTimeAndNeverExceedsCap() {
        stubDefaultCrop();
        when(benchmarkService.getBenchmark(1L, "Madurai")).thenReturn(benchmark("10.00", "1.00", "20.00"));
        LocalDateTime now = LocalDateTime.now();

        var fresh = service.suggest(1L, "Madurai", new BigDecimal("10"), now);
        var halfLife = service.suggest(1L, "Madurai", new BigDecimal("10"), now.minusHours(12));
        var beyondLife = service.suggest(1L, "Madurai", new BigDecimal("10"), now.minusHours(48));

        assertNumericEquals("0", fresh.spoilageDiscPct());
        assertTrue(halfLife.spoilageDiscPct().compareTo(fresh.spoilageDiscPct()) > 0);
        assertNumericEquals("0.10", beyondLife.spoilageDiscPct());
    }

    @Test
    void listingLogStoresTheFinalPriceChosenByTheFarmer() {
        stubDefaultCrop();
        when(benchmarkService.getBenchmark(1L, "Madurai")).thenReturn(benchmark("10.00", "5.00", "15.00"));
        when(logRepository.save(any(PriceSuggestionLog.class))).thenAnswer(invocation -> {
            PriceSuggestionLog log = invocation.getArgument(0);
            if (log.getId() == null) log.setId(91L);
            return log;
        });
        PriceSuggestionLog draft = new PriceSuggestionLog();
        draft.setId(91L);
        draft.setFarmerId(7L);
        draft.setCropId(1L);
        draft.setDistrict("Madurai");
        when(logRepository.findByIdAndFarmerIdAndListingIdIsNull(91L, 7L)).thenReturn(Optional.of(draft));

        var suggestion = service.suggestForFarmer(7L, 1L, "Madurai", new BigDecimal("10"), LocalDateTime.now());
        service.linkListingPrice(suggestion.suggestionId(), 7L, 55L, 1L,
                "Madurai", new BigDecimal("10"), new BigDecimal("8.75"));

        ArgumentCaptor<PriceSuggestionLog> captor = ArgumentCaptor.forClass(PriceSuggestionLog.class);
        verify(logRepository, org.mockito.Mockito.times(2)).save(captor.capture());
        PriceSuggestionLog finalLog = captor.getAllValues().get(1);
        assertEquals(55L, finalLog.getListingId());
        assertNumericEquals("8.75", finalLog.getFarmerPricePerKg());
    }

    private CropCatalog crop(String floor, int shelfLifeHours) {
        CropCatalog crop = new CropCatalog();
        crop.setId(1L);
        crop.setName("Tomato");
        crop.setAgmarknetCommodity("Tomato");
        crop.setMinPricePerKg(new BigDecimal(floor));
        crop.setShelfLifeHours(shelfLifeHours);
        crop.setActive(true);
        return crop;
    }

    private BenchmarkResponse benchmark(String modal, String min, String max) {
        return new BenchmarkResponse(new BigDecimal(modal), new BigDecimal(min), new BigDecimal(max),
                LocalDate.now(), "TODAY", "Madurai Market", BenchmarkService.ATTRIBUTION, false);
    }

    private void assertNumericEquals(String expected, BigDecimal actual) {
        assertEquals(0, new BigDecimal(expected).compareTo(actual));
    }
}