package com.farmeragri.dto;

public record PriceRefreshResponse(
        int fetched,
        int inserted,
        int updated,
        int skipped,
        String status) {
}