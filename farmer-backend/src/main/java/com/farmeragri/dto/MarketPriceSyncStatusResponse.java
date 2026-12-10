package com.farmeragri.dto;

import java.time.LocalDateTime;
import java.util.List;

public record MarketPriceSyncStatusResponse(
        String status,
        String refreshMode,
        String dailyTime,
        LocalDateTime lastSuccessAt,
        LocalDateTime nextScheduledAt,
        long activeRecordCount,
        int lastFetched,
        int lastInserted,
        int lastUpdated,
        int lastDeleted,
        int lastSkipped,
        String lastError,
        List<SyncLogEntry> logs) {

    public record SyncLogEntry(
            Long id,
            String triggerType,
            String status,
            int recordsFetched,
            int recordsInserted,
            int recordsUpdated,
            int recordsDeleted,
            int recordsSkipped,
            String errorMessage,
            String triggeredBy,
            LocalDateTime startedAt,
            LocalDateTime completedAt) {
    }
}
