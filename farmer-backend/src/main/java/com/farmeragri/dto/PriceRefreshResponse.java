package com.farmeragri.dto;

import java.time.LocalDateTime;

public record PriceRefreshResponse(
        int fetched,
        int inserted,
        int updated,
        int deleted,
        int skipped,
        String status,
        String message,
        Long logId,
        LocalDateTime syncedAt) {

    public PriceRefreshResponse(int fetched, int inserted, int updated, int skipped, String status) {
        this(fetched, inserted, updated, 0, skipped, status, null, null, null);
    }
}
