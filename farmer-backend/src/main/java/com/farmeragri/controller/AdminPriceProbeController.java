package com.farmeragri.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.farmeragri.dto.PriceRefreshResponse;
import com.farmeragri.service.DataGovPriceProbeService;
import com.farmeragri.service.MandiPriceRefreshService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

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
    public ResponseEntity<PriceRefreshResponse> refresh() {
        try {
            PriceRefreshResponse response = refreshService.refresh();
            if ("ALREADY_RUNNING".equals(response.status())) {
                return ResponseEntity.status(HttpStatus.CONFLICT).body(response);
            }
            return ResponseEntity.ok(response);
        } catch (RuntimeException exception) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(new PriceRefreshResponse(0, 0, 0, 0, "FAILED"));
        }
    }

    @GetMapping("/api/admin/price/commodities")
    public ResponseEntity<java.util.List<String>> commodities() {
        return ResponseEntity.ok(refreshService.commodities());
    }
}