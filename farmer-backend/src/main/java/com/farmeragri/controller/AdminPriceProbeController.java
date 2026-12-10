package com.farmeragri.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.farmeragri.dto.MarketPriceScheduleRequest;
import com.farmeragri.dto.MarketPriceSyncStatusResponse;
import com.farmeragri.dto.PriceRefreshResponse;
import com.farmeragri.service.DataGovPriceProbeService;
import com.farmeragri.service.MandiPriceRefreshService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequiredArgsConstructor
public class AdminPriceProbeController {

    private final DataGovPriceProbeService probeService;
    private final MandiPriceRefreshService refreshService;
    private final ObjectMapper objectMapper;

    @GetMapping("/api/admin/price/probe")
    public ResponseEntity<JsonNode> probe() {
        try {
            return ResponseEntity.ok(probeService.probe());
        } catch (RuntimeException exception) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(objectMapper.createObjectNode().put("message", "data.gov.in probe failed"));
        }
    }

    @PostMapping("/api/admin/price/refresh")
    public ResponseEntity<PriceRefreshResponse> refresh(Authentication authentication) {
        String adminActor = authentication == null ? "ADMIN" : authentication.getName();
        try {
            PriceRefreshResponse response = refreshService.refresh("MANUAL", adminActor);
            if ("ALREADY_RUNNING".equals(response.status())) {
                return ResponseEntity.status(HttpStatus.CONFLICT).body(response);
            }
            return ResponseEntity.ok(response);
        } catch (RuntimeException exception) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(new PriceRefreshResponse(0, 0, 0, 0, 0, "FAILED",
                            exception.getMessage() == null ? "Market price refresh failed" : exception.getMessage(),
                            null, LocalDateTime.now(MandiPriceRefreshService.IST)));
        }
    }

    @GetMapping("/api/admin/price/status")
    public ResponseEntity<MarketPriceSyncStatusResponse> status() {
        return ResponseEntity.ok(refreshService.getStatus());
    }

    @PutMapping("/api/admin/price/schedule")
    public ResponseEntity<MarketPriceSyncStatusResponse> updateSchedule(
            @RequestBody MarketPriceScheduleRequest request,
            Authentication authentication) {
        String adminActor = authentication == null ? "ADMIN" : authentication.getName();
        return ResponseEntity.ok(refreshService.updateSchedule(
                request.getRefreshMode(), request.getDailyTime(), adminActor));
    }

    @GetMapping("/api/admin/price/commodities")
    public ResponseEntity<List<String>> commodities() {
        return ResponseEntity.ok(refreshService.commodities());
    }
}
