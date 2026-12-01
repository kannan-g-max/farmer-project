package com.farmeragri.service;

import com.farmeragri.entity.MandiPriceDaily;
import com.farmeragri.repository.MandiMarketRepository;
import com.farmeragri.repository.MandiPriceDailyRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ContextConfiguration;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;

@DataJpaTest
@Import(MandiPricePersistenceService.class)
@ContextConfiguration(classes = com.example.farmer_backend.FarmerBackendApplication.class)
class MandiPricePersistenceServiceTest {

    @Autowired
    private MandiPricePersistenceService persistenceService;

    @Autowired
    private MandiPriceDailyRepository priceRepository;

    @Autowired
    private MandiMarketRepository marketRepository;

    @Test
    void repeatedPullUpdatesExistingRecordWithoutCreatingDuplicates() {
        MandiPriceRecord firstPull = record("2100");
        MandiPriceRecord secondPull = record("2200");

        var firstCounts = persistenceService.upsert(List.of(firstPull));
        var secondCounts = persistenceService.upsert(List.of(secondPull));

        assertEquals(1, firstCounts.inserted());
        assertEquals(0, firstCounts.updated());
        assertEquals(0, secondCounts.inserted());
        assertEquals(1, secondCounts.updated());
        assertEquals(1, priceRepository.count());
        assertEquals(1, marketRepository.count());
        MandiPriceDaily saved = priceRepository.findAll().get(0);
        assertEquals(new BigDecimal("2200"), saved.getModalPriceQuintal());
    }

    @Test
    void sameMarketNameInDifferentDistrictsStaysSeparate() {
        LocalDate arrivalDate = LocalDate.of(2026, 11, 28);
        MandiPriceRecord madurai = new MandiPriceRecord("Tamil Nadu", "Madurai", "APMC", "Tomato",
                "Hybrid", "FAQ", arrivalDate, new BigDecimal("1200"), new BigDecimal("2800"),
                new BigDecimal("2100"));
        MandiPriceRecord salem = new MandiPriceRecord("Tamil Nadu", "Salem", "APMC", "Tomato",
                "Hybrid", "FAQ", arrivalDate, new BigDecimal("1300"), new BigDecimal("2900"),
                new BigDecimal("2300"));

        var counts = persistenceService.upsert(List.of(madurai, salem));

        assertEquals(2, counts.inserted());
        assertEquals(2, priceRepository.count());
        assertEquals(2, marketRepository.count());
        assertEquals(2, priceRepository.findAll().stream()
                .map(row -> row.getModalPriceQuintal())
                .distinct()
                .count());
    }

    @Test
    void removesLargeOutdatedSnapshotInBoundedBatches() {
        LocalDate today = LocalDate.now();
        List<MandiPriceDaily> outdated = new ArrayList<>();
        for (int i = 0; i < 1100; i++) {
            MandiPriceDaily row = new MandiPriceDaily();
            row.setState("Tamil Nadu");
            row.setDistrict("Madurai");
            row.setMarket("Old Market " + i);
            row.setCommodity("Tomato");
            row.setVariety("Hybrid");
            row.setGrade("FAQ");
            row.setArrivalDate(today.minusDays(1));
            row.setMinPriceQuintal(new BigDecimal("1200"));
            row.setMaxPriceQuintal(new BigDecimal("2800"));
            row.setModalPriceQuintal(new BigDecimal("2100"));
            row.setPulledAt(LocalDateTime.now());
            outdated.add(row);
        }
        priceRepository.saveAll(outdated);

        MandiPriceRecord fresh = new MandiPriceRecord("Tamil Nadu", "Madurai", "New Market", "Tomato",
                "Hybrid", "FAQ", today, new BigDecimal("1200"), new BigDecimal("2800"),
                new BigDecimal("2200"));

        var counts = persistenceService.replaceSnapshot(List.of(fresh), Set.of("tamil nadu"), true);

        assertEquals(1100, counts.deleted());
        assertEquals(1, priceRepository.count());
        assertEquals("New Market", priceRepository.findAll().get(0).getMarket());
    }

    private MandiPriceRecord record(String modalPrice) {
        return new MandiPriceRecord("Tamil Nadu", "Madurai", "Madurai", "Tomato", "Hybrid", "FAQ",
                LocalDate.of(2026, 11, 28), new BigDecimal("1200"), new BigDecimal("2800"),
                new BigDecimal(modalPrice));
    }
}