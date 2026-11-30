package com.farmeragri.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.farmeragri.config.DataGovProperties;
import com.farmeragri.dto.PriceRefreshResponse;
import com.farmeragri.repository.MandiPriceDailyRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

@Slf4j
@Service
@RequiredArgsConstructor
public class MandiPriceRefreshService {

    private final DataGovApiClient apiClient;
    private final DataGovProperties properties;
    private final MandiPriceRecordParser parser;
    private final MandiPricePersistenceService persistenceService;
    private final MandiPriceDailyRepository priceRepository;
    private final AtomicBoolean running = new AtomicBoolean();

    public PriceRefreshResponse refresh() {
        if (!running.compareAndSet(false, true)) {
            return new PriceRefreshResponse(0, 0, 0, 0, "ALREADY_RUNNING");
        }
        try {
            List<MandiPriceRecord> validRecords = new ArrayList<>();
            int fetched = 0;
            int offset = 0;
            while (true) {
                JsonNode page = apiClient.fetchPage(offset, properties.getPageSize());
                JsonNode records = page.path("records");
                int pageCount = records.size();
                fetched += pageCount;
                records.forEach(record -> parser.parse(record).ifPresentOrElse(
                        validRecords::add,
                        () -> log.debug("Skipping an invalid Agmarknet price record")));
                if (pageCount < properties.getPageSize()) {
                    break;
                }
                offset += properties.getPageSize();
            }

            int skipped = fetched - validRecords.size();
            MandiPricePersistenceService.WriteCounts writes = persistenceService.upsert(validRecords);
            log.info("Tamil Nadu mandi refresh finished: fetched={}, inserted={}, updated={}, skipped={}",
                    fetched, writes.inserted(), writes.updated(), skipped);
            return new PriceRefreshResponse(fetched, writes.inserted(), writes.updated(), skipped, "COMPLETED");
        } catch (RuntimeException exception) {
            log.error("Tamil Nadu mandi refresh failed ({})", exception.getClass().getSimpleName());
            throw exception;
        } finally {
            running.set(false);
        }
    }

    public List<String> commodities() {
        return priceRepository.findDistinctCommoditiesByState(properties.getState());
    }
}