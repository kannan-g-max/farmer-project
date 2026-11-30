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
import java.util.List;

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

    private MandiPriceRecord record(String modalPrice) {
        return new MandiPriceRecord("Tamil Nadu", "Madurai", "Madurai", "Tomato", "Hybrid", "FAQ",
                LocalDate.of(2026, 11, 28), new BigDecimal("1200"), new BigDecimal("2800"),
                new BigDecimal(modalPrice));
    }
}