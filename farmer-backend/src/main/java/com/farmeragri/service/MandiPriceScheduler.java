package com.farmeragri.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class MandiPriceScheduler {

    private final MandiPriceRefreshService refreshService;

    @Scheduled(cron = "0 30 14 * * *", zone = "Asia/Kolkata")
    public void refreshAt1430() {
        runScheduledRefresh();
    }

    @Scheduled(cron = "0 0 19 * * *", zone = "Asia/Kolkata")
    public void refreshAt1900() {
        runScheduledRefresh();
    }

    private void runScheduledRefresh() {
        try {
            refreshService.refresh();
        } catch (RuntimeException exception) {
            log.error("Scheduled Tamil Nadu mandi price refresh failed ({})", exception.getClass().getSimpleName());
        }
    }
}