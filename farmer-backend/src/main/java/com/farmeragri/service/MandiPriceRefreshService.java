package com.farmeragri.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.farmeragri.config.DataGovProperties;
import com.farmeragri.dto.MarketPriceSyncStatusResponse;
import com.farmeragri.dto.PriceRefreshResponse;
import com.farmeragri.entity.MarketPriceSyncConfig;
import com.farmeragri.entity.MarketPriceSyncLog;
import com.farmeragri.exception.ApiException;
import com.farmeragri.repository.MandiPriceDailyRepository;
import com.farmeragri.repository.MarketPriceSyncConfigRepository;
import com.farmeragri.repository.MarketPriceSyncLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

@Slf4j
@Service
@RequiredArgsConstructor
public class MandiPriceRefreshService {

    public static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    private final DataGovApiClient apiClient;
    private final DataGovProperties properties;
    private final MandiPriceRecordParser parser;
    private final MandiPricePersistenceService persistenceService;
    private final MandiPriceDailyRepository priceRepository;
    private final MarketPriceSyncConfigRepository syncConfigRepository;
    private final MarketPriceSyncLogRepository syncLogRepository;
    private final AtomicBoolean running = new AtomicBoolean();

    public PriceRefreshResponse refresh() {
        return refresh("MANUAL", "SYSTEM");
    }

    public PriceRefreshResponse refresh(String triggerType, String triggeredBy) {
        if (!running.compareAndSet(false, true)) {
            return new PriceRefreshResponse(0, 0, 0, 0, 0, "ALREADY_RUNNING",
                    "A market price synchronization is already in progress.", null, null);
        }

        LocalDateTime startedAt = LocalDateTime.now(IST);
        MarketPriceSyncLog syncLog = new MarketPriceSyncLog();
        syncLog.setTriggerType(StringUtils.hasText(triggerType) ? triggerType : "MANUAL");
        syncLog.setStatus(MarketPriceSyncLog.STATUS_IN_PROGRESS);
        syncLog.setTriggeredBy(StringUtils.hasText(triggeredBy) ? triggeredBy : "SYSTEM");
        syncLog.setStartedAt(startedAt);

        int fetched = 0;
        try {
            syncLog = syncLogRepository.save(syncLog);
            List<MandiPriceRecord> validRecords = new ArrayList<>();
            int offset = 0;
            int pageSize = Math.max(1, properties.getPageSize());
            int maxPages = Math.max(1, properties.getMaxPages());
            boolean reachedEnd = false;

            for (int pageIndex = 0; pageIndex < maxPages; pageIndex++) {
                JsonNode page = apiClient.fetchPage(offset, pageSize);
                JsonNode records = page.path("records");
                int pageCount = records.size();
                fetched += pageCount;
                records.forEach(record -> parser.parse(record).ifPresentOrElse(
                        validRecords::add,
                        () -> log.debug("Skipping an invalid Agmarknet price record")));
                if (pageCount < pageSize) {
                    reachedEnd = true;
                    break;
                }
                offset += pageSize;
            }

            if (!reachedEnd) {
                throw new IllegalStateException("Agmarknet response exceeded configured page limit; existing market data was preserved.");
            }

            if (fetched == 0 || validRecords.isEmpty()) {
                throw new IllegalStateException(
                        "Agmarknet returned no valid market records (fetched=" + fetched + "); existing market data was preserved.");
            }

            int skipped = Math.max(0, fetched - validRecords.size());
                Set<String> refreshedStates = validRecords.stream()
                    .map(record -> record.state().trim().toLowerCase(Locale.ROOT))
                    .collect(Collectors.toSet());
                MandiPricePersistenceService.SyncWriteCounts writes = persistenceService.replaceSnapshot(
                    validRecords, refreshedStates, skipped == 0);

            LocalDateTime completedAt = LocalDateTime.now(IST);
            syncLog.setStatus(MarketPriceSyncLog.STATUS_SUCCESS);
            syncLog.setRecordsFetched(fetched);
            syncLog.setRecordsInserted(writes.inserted());
            syncLog.setRecordsUpdated(writes.updated());
            syncLog.setRecordsDeleted(writes.deleted());
            syncLog.setRecordsSkipped(skipped);
            syncLog.setCompletedAt(completedAt);
            syncLogRepository.save(syncLog);

            MarketPriceSyncConfig config = getOrCreateConfig();
            config.setLastSuccessAt(completedAt);
            if (MarketPriceSyncConfig.MODE_DAILY.equalsIgnoreCase(config.getRefreshMode())) {
                config.setNextScheduledAt(computeNextDailyRun(completedAt, config.getDailyTime(), true));
            }
            syncConfigRepository.save(config);

            log.info("Mandi price refresh completed: fetched={}, inserted={}, updated={}, deleted={}, skipped={}",
                    fetched, writes.inserted(), writes.updated(), writes.deleted(), skipped);
            return new PriceRefreshResponse(fetched, writes.inserted(), writes.updated(), writes.deleted(), skipped,
                    "COMPLETED", "Market prices synchronized successfully", syncLog.getId(), completedAt);
        } catch (RuntimeException exception) {
            LocalDateTime completedAt = LocalDateTime.now(IST);
            syncLog.setStatus(MarketPriceSyncLog.STATUS_FAILED);
            syncLog.setRecordsFetched(fetched);
            syncLog.setErrorMessage(exception.getMessage() == null ? exception.getClass().getSimpleName() : exception.getMessage());
            syncLog.setCompletedAt(completedAt);
            if (syncLog.getId() != null) {
                try {
                    syncLogRepository.save(syncLog);
                } catch (RuntimeException logException) {
                    log.error("Unable to persist failed synchronization log ({})",
                            logException.getClass().getSimpleName());
                }
            }
            log.error("Mandi price refresh failed ({}): {}", exception.getClass().getSimpleName(), exception.getMessage());
            throw exception;
        } finally {
            running.set(false);
        }
    }

    public MarketPriceSyncStatusResponse getStatus() {
        MarketPriceSyncConfig config = getOrCreateConfig();
        List<MarketPriceSyncLog> recentLogs = syncLogRepository.findTop20ByOrderByStartedAtDescIdDesc();
        MarketPriceSyncLog latest = recentLogs.isEmpty() ? null : recentLogs.get(0);

        // A process that was killed mid-refresh can leave an IN_PROGRESS row behind.
        // Only treat it as active while this JVM is actually running a refresh or the
        // log started recently; otherwise fall back to the last terminal outcome.
        LocalDateTime staleBefore = LocalDateTime.now(IST).minusMinutes(15);
        boolean recentInProgress = latest != null
                && MarketPriceSyncLog.STATUS_IN_PROGRESS.equals(latest.getStatus())
                && latest.getStartedAt() != null
                && latest.getStartedAt().isAfter(staleBefore);
        String displayStatus;
        if (running.get() || recentInProgress) {
            displayStatus = "In Progress";
        } else if (latest == null) {
            displayStatus = "Not Run";
        } else if (MarketPriceSyncLog.STATUS_SUCCESS.equals(latest.getStatus())) {
            displayStatus = "Success";
        } else {
            displayStatus = "Failed";
        }

        List<MarketPriceSyncStatusResponse.SyncLogEntry> logEntries = recentLogs.stream()
                .map(entry -> new MarketPriceSyncStatusResponse.SyncLogEntry(
                        entry.getId(),
                        entry.getTriggerType(),
                        formatLogStatus(entry.getStatus()),
                        entry.getRecordsFetched(),
                        entry.getRecordsInserted(),
                        entry.getRecordsUpdated(),
                        entry.getRecordsDeleted(),
                        entry.getRecordsSkipped(),
                        entry.getErrorMessage(),
                        entry.getTriggeredBy(),
                        entry.getStartedAt(),
                        entry.getCompletedAt()))
                .toList();

        return new MarketPriceSyncStatusResponse(
                displayStatus,
                config.getRefreshMode(),
                config.getDailyTime(),
                config.getLastSuccessAt(),
                config.getNextScheduledAt(),
                priceRepository.count(),
                latest == null ? 0 : latest.getRecordsFetched(),
                latest == null ? 0 : latest.getRecordsInserted(),
                latest == null ? 0 : latest.getRecordsUpdated(),
                latest == null ? 0 : latest.getRecordsDeleted(),
                latest == null ? 0 : latest.getRecordsSkipped(),
                latest == null ? null : latest.getErrorMessage(),
                logEntries
        );
    }

    public MarketPriceSyncStatusResponse updateSchedule(String refreshMode, String dailyTime, String updatedBy) {
        if (!StringUtils.hasText(refreshMode)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Refresh mode is required (DAILY or MANUAL)");
        }
        String normalizedMode = refreshMode.trim().toUpperCase(Locale.ROOT);
        if (!MarketPriceSyncConfig.MODE_DAILY.equals(normalizedMode)
                && !MarketPriceSyncConfig.MODE_MANUAL.equals(normalizedMode)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Refresh mode must be DAILY or MANUAL");
        }

        MarketPriceSyncConfig config = getOrCreateConfig();
        String targetTime = StringUtils.hasText(dailyTime) ? dailyTime.trim() : config.getDailyTime();
        try {
            LocalTime.parse(targetTime);
        } catch (DateTimeParseException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Daily refresh time must be in HH:mm format");
        }

        config.setRefreshMode(normalizedMode);
        config.setDailyTime(targetTime);
        config.setUpdatedBy(updatedBy);
        if (MarketPriceSyncConfig.MODE_MANUAL.equals(normalizedMode)) {
            config.setNextScheduledAt(null);
        } else {
            config.setNextScheduledAt(computeNextDailyRun(LocalDateTime.now(IST), targetTime, false));
        }
        syncConfigRepository.save(config);
        return getStatus();
    }

    // The config is a singleton (id = 1). Serialize creation so a scheduler tick and an
    // admin request cannot both try to insert the same row on a cold start.
    public synchronized MarketPriceSyncConfig getOrCreateConfig() {
        return syncConfigRepository.findById(MarketPriceSyncConfig.SINGLETON_ID)
                .orElseGet(() -> {
                    MarketPriceSyncConfig config = new MarketPriceSyncConfig();
                    config.setId(MarketPriceSyncConfig.SINGLETON_ID);
                    config.setRefreshMode(MarketPriceSyncConfig.MODE_DAILY);
                    config.setDailyTime("06:00");
                    config.setNextScheduledAt(computeNextDailyRun(LocalDateTime.now(IST), "06:00", false));
                    return syncConfigRepository.save(config);
                });
    }

    public void runScheduledIfDue() {
        MarketPriceSyncConfig config = getOrCreateConfig();
        if (!MarketPriceSyncConfig.MODE_DAILY.equalsIgnoreCase(config.getRefreshMode())) {
            return;
        }
        LocalDateTime now = LocalDateTime.now(IST);
        LocalDateTime nextRun = config.getNextScheduledAt();
        if (nextRun == null) {
            config.setNextScheduledAt(computeNextDailyRun(now, config.getDailyTime(), false));
            syncConfigRepository.save(config);
            return;
        }
        if (now.isBefore(nextRun)) {
            return;
        }
        // Advance nextScheduledAt first so repeated ticks don't re-trigger in the same window if sync fails.
        config.setNextScheduledAt(computeNextDailyRun(now, config.getDailyTime(), true));
        syncConfigRepository.save(config);
        refresh("SCHEDULED", "SCHEDULER");
    }

    public List<String> commodities() {
        if (!StringUtils.hasText(properties.getState()) || "ALL".equalsIgnoreCase(properties.getState().trim())) {
            return priceRepository.findDistinctCommodities();
        }
        return priceRepository.findDistinctCommoditiesByState(properties.getState());
    }

    private LocalDateTime computeNextDailyRun(LocalDateTime reference, String dailyTime, boolean forceTomorrow) {
        LocalTime target = LocalTime.parse(StringUtils.hasText(dailyTime) ? dailyTime : "06:00");
        LocalDate date = reference.toLocalDate();
        LocalDateTime candidate = LocalDateTime.of(date, target);
        if (forceTomorrow || !reference.isBefore(candidate)) {
            candidate = LocalDateTime.of(date.plusDays(1), target);
        }
        return candidate;
    }

    private String formatLogStatus(String status) {
        if (MarketPriceSyncLog.STATUS_SUCCESS.equals(status)) return "Success";
        if (MarketPriceSyncLog.STATUS_FAILED.equals(status)) return "Failed";
        if (MarketPriceSyncLog.STATUS_IN_PROGRESS.equals(status)) return "In Progress";
        return status;
    }
}
