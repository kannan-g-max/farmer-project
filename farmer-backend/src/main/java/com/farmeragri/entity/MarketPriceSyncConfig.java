package com.farmeragri.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "market_price_sync_config")
public class MarketPriceSyncConfig {

    public static final long SINGLETON_ID = 1L;
    public static final String MODE_DAILY = "DAILY";
    public static final String MODE_MANUAL = "MANUAL";

    @Id
    private Long id = SINGLETON_ID;

    @Column(name = "refresh_mode", nullable = false, length = 20)
    private String refreshMode = MODE_DAILY;

    @Column(name = "daily_time", nullable = false, length = 5)
    private String dailyTime = "06:00";

    @Column(name = "last_success_at")
    private LocalDateTime lastSuccessAt;

    @Column(name = "next_scheduled_at")
    private LocalDateTime nextScheduledAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "updated_by", length = 120)
    private String updatedBy;

    @PrePersist
    @PreUpdate
    public void touchUpdatedAt() {
        updatedAt = LocalDateTime.now();
        if (refreshMode == null || refreshMode.isBlank()) {
            refreshMode = MODE_DAILY;
        }
        if (dailyTime == null || dailyTime.isBlank()) {
            dailyTime = "06:00";
        }
    }
}
