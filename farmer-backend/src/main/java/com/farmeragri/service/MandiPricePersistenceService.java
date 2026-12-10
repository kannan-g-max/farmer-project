package com.farmeragri.service;

import com.farmeragri.entity.MandiMarket;
import com.farmeragri.entity.MandiPriceDaily;
import com.farmeragri.repository.MandiMarketRepository;
import com.farmeragri.repository.MandiPriceDailyRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class MandiPricePersistenceService {

    // Hibernate builds one IN predicate per id in deleteAllInBatch. Very large lists
    // (a full Agmarknet snapshot) overflow the HQL parser, so delete in bounded chunks.
    private static final int DELETE_BATCH_SIZE = 500;

    private final MandiMarketRepository marketRepository;
    private final MandiPriceDailyRepository priceRepository;

    @Transactional
    public WriteCounts upsert(List<MandiPriceRecord> records) {
        SyncWriteCounts counts = persistRecords(records, Set.of(), false);
        return new WriteCounts(counts.inserted(), counts.updated());
    }

    @Transactional
    public SyncWriteCounts replaceSnapshot(List<MandiPriceRecord> records) {
        Set<String> states = records == null ? Set.of() : records.stream()
                .map(MandiPriceRecord::state)
                .filter(java.util.Objects::nonNull)
                .map(MandiPricePersistenceService::keyPart)
                .collect(java.util.stream.Collectors.toSet());
        return replaceSnapshot(records, states, true);
    }

    @Transactional
    public SyncWriteCounts replaceSnapshot(List<MandiPriceRecord> records, Set<String> statesToReplace,
                                           boolean deleteOutdated) {
        if (records == null || records.isEmpty()) {
            throw new IllegalStateException("Refreshed market dataset is empty; preserving existing valid records");
        }
        Set<String> normalizedStates = statesToReplace == null ? Set.of() : statesToReplace.stream()
                .map(MandiPricePersistenceService::keyPart)
                .collect(java.util.stream.Collectors.toSet());
        return persistRecords(records, normalizedStates, deleteOutdated);
    }

    private SyncWriteCounts persistRecords(List<MandiPriceRecord> records, Set<String> statesToReplace,
                                           boolean deleteOutdated) {
        Map<PriceKey, MandiPriceRecord> deduplicated = new LinkedHashMap<>();
        for (MandiPriceRecord record : records) {
            PriceKey key = PriceKey.from(record);
            deduplicated.put(key, record);
        }

        Set<MarketKey> knownMarkets = new HashSet<>();
        for (MandiMarket existingMarket : marketRepository.findAll()) {
            knownMarkets.add(MarketKey.of(existingMarket.getState(), existingMarket.getDistrict(), existingMarket.getMarketName()));
        }

        Map<PriceKey, MandiPriceDaily> existingPrices = new LinkedHashMap<>();
        for (MandiPriceDaily existing : priceRepository.findAll()) {
            existingPrices.put(PriceKey.from(existing), existing);
        }

        int inserted = 0;
        int updated = 0;
        LocalDateTime now = LocalDateTime.now();
        List<MandiMarket> newMarkets = new ArrayList<>();
        List<MandiPriceDaily> toSave = new ArrayList<>();

        for (Map.Entry<PriceKey, MandiPriceRecord> entry : deduplicated.entrySet()) {
            MandiPriceRecord record = entry.getValue();
            MarketKey marketKey = MarketKey.of(record.state(), record.district(), record.market());
            if (knownMarkets.add(marketKey)) {
                MandiMarket market = new MandiMarket();
                market.setState(record.state().trim());
                market.setDistrict(record.district().trim());
                market.setMarketName(record.market().trim());
                newMarkets.add(market);
            }

            MandiPriceDaily existing = existingPrices.get(entry.getKey());
            boolean isInsert = existing == null;
            MandiPriceDaily price = isInsert ? new MandiPriceDaily() : existing;
            if (isInsert) {
                price.setVariety(normalize(record.variety()));
                price.setGrade(normalize(record.grade()));
            }
            price.setState(record.state().trim());
            price.setDistrict(record.district().trim());
            price.setMarket(record.market().trim());
            price.setCommodity(record.commodity().trim());
            price.setArrivalDate(record.arrivalDate());
            price.setMinPriceQuintal(record.minPriceQuintal());
            price.setMaxPriceQuintal(record.maxPriceQuintal());
            price.setModalPriceQuintal(record.modalPriceQuintal());
            price.setPulledAt(now);
            toSave.add(price);

            if (isInsert) {
                inserted++;
            } else {
                updated++;
            }
        }

        if (!newMarkets.isEmpty()) {
            marketRepository.saveAll(newMarkets);
        }
        if (!toSave.isEmpty()) {
            priceRepository.saveAll(toSave);
        }

        int deleted = 0;
        if (deleteOutdated && !statesToReplace.isEmpty()) {
            List<MandiPriceDaily> outdated = new ArrayList<>();
            for (Map.Entry<PriceKey, MandiPriceDaily> entry : existingPrices.entrySet()) {
                boolean inRefreshedState = statesToReplace.contains(keyPart(entry.getValue().getState()));
                if (inRefreshedState && !deduplicated.containsKey(entry.getKey())) {
                    outdated.add(entry.getValue());
                }
            }
            if (!outdated.isEmpty()) {
                deleted = outdated.size();
                for (int from = 0; from < outdated.size(); from += DELETE_BATCH_SIZE) {
                    int to = Math.min(from + DELETE_BATCH_SIZE, outdated.size());
                    priceRepository.deleteAllInBatch(outdated.subList(from, to));
                }
            }
        }

        return new SyncWriteCounts(inserted, updated, deleted);
    }

    private static String normalize(String value) {
        return value == null ? "" : value.trim();
    }

    private static String keyPart(String value) {
        return normalize(value).toLowerCase(Locale.ROOT);
    }

    private record PriceKey(String state, String district, String market, String commodity, String variety,
                            String grade, LocalDate arrivalDate) {
        static PriceKey from(MandiPriceRecord record) {
            return new PriceKey(
                    keyPart(record.state()),
                    keyPart(record.district()),
                    keyPart(record.market()),
                    keyPart(record.commodity()),
                    keyPart(record.variety()),
                    keyPart(record.grade()),
                    record.arrivalDate());
        }

        static PriceKey from(MandiPriceDaily entity) {
            return new PriceKey(
                    keyPart(entity.getState()),
                    keyPart(entity.getDistrict()),
                    keyPart(entity.getMarket()),
                    keyPart(entity.getCommodity()),
                    keyPart(entity.getVariety()),
                    keyPart(entity.getGrade()),
                    entity.getArrivalDate());
        }
    }

    private record MarketKey(String state, String district, String market) {
        static MarketKey of(String state, String district, String market) {
            return new MarketKey(keyPart(state), keyPart(district), keyPart(market));
        }
    }

    public record WriteCounts(int inserted, int updated) {
    }

    public record SyncWriteCounts(int inserted, int updated, int deleted) {
    }
}
