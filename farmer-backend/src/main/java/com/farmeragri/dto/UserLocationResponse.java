package com.farmeragri.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record UserLocationResponse(String role, Long userId, BigDecimal latitude,
                                   BigDecimal longitude, LocalDateTime updatedAt) {
}