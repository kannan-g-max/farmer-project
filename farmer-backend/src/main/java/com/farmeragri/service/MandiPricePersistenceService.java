package com.farmeragri.service;

import com.farmeragri.entity.MandiMarket;
import com.farmeragri.entity.MandiPriceDaily;
import com.farmeragri.repository.MandiMarketRepository;
import com.farmeragri.repository.MandiPriceDailyRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class MandiPricePersistenceService {

    private final MandiMarketRepository marketRepository;
    private final MandiPriceDailyRepository priceRepository;

    @Transactional
    public WriteCounts upsert(List<MandiPriceRecord> records) {
        int inserted = 0;
        int updated = 0;
        for (MandiPriceRecord record : records) {
            if (!marketRepository.existsByStateIgnoreCaseAndDistrictIgnoreCaseAndMarketNameIgnoreCase(
                    record.state(), record.district(), record.market())) {
                MandiMarket market = new MandiMarket();
                market.setState(record.state());
                market.setDistrict(record.district());
                market.setMarketName(record.market());
                marketRepository.save(market);
            }

            String variety = normalize(record.variety());
            String grade = normalize(record.grade());
                var existingPrice = priceRepository.findByMarketAndCommodityAndVarietyAndGradeAndArrivalDate(
                    record.market(), record.commodity(), variety, grade, record.arrivalDate());
                boolean isInsert = existingPrice.isEmpty();
                MandiPriceDaily price = existingPrice.orElseGet(MandiPriceDaily::new);
            if (isInsert) {
                price.setVariety(variety);
                price.setGrade(grade);
            }
            price.setState(record.state());
            price.setDistrict(record.district());
            price.setMarket(record.market());
            price.setCommodity(record.commodity());
            price.setArrivalDate(record.arrivalDate());
            price.setMinPriceQuintal(record.minPriceQuintal());
            price.setMaxPriceQuintal(record.maxPriceQuintal());
            price.setModalPriceQuintal(record.modalPriceQuintal());
            price.setPulledAt(LocalDateTime.now());
            priceRepository.save(price);
            if (isInsert) {
                inserted++;
            } else {
                updated++;
            }
        }
        return new WriteCounts(inserted, updated);
    }

    private String normalize(String value) {
        return value == null ? "" : value.trim();
    }

    public record WriteCounts(int inserted, int updated) {
    }
}