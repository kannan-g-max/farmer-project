package com.farmeragri.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@ConditionalOnProperty(name = "market-price.scheduler.enabled", havingValue = "true", matchIfMissing = true)
@RequiredArgsConstructor
public class MandiPriceScheduler {

    private final MandiPriceRefreshService refreshService;

    @Scheduled(cron = "0 * * * * *", zone = "Asia/Kolkata")
    public void checkScheduleAndRefresh() {
        try {
            refreshService.runScheduledIfDue();
        } catch (RuntimeException exception) {
            log.error("Scheduled mandi price refresh failed ({}): {}",
                    exception.getClass().getSimpleName(), exception.getMessage());
        }
    }
}
