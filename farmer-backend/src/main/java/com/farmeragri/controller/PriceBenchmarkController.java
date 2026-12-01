package com.farmeragri.controller;

import com.farmeragri.dto.BenchmarkResponse;
import com.farmeragri.entity.CropCatalog;
import com.farmeragri.exception.ApiException;
import com.farmeragri.security.JwtService;
import com.farmeragri.service.BenchmarkService;
import com.farmeragri.service.CatalogService;
import io.jsonwebtoken.Claims;
import org.springframework.http.HttpStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class PriceBenchmarkController {

    private final BenchmarkService benchmarkService;
    private final CatalogService catalogService;
    private final JwtService jwtService;

    @GetMapping("/api/price/benchmark")
    public ResponseEntity<BenchmarkResponse> benchmark(@RequestParam Long cropId,
                                                       @RequestParam String district,
                                                       @RequestParam(required = false) String state,
                                                       @RequestParam(required = false) String market,
                                                       @RequestHeader("Authorization") String authorization) {
        String role = roleFromToken(authorization);
        if (!"PUBLIC".equals(role) && !"VENDOR".equals(role)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only vendors can view market benchmarks");
        }
        return ResponseEntity.ok((state == null && market == null)
                ? benchmarkService.getBenchmark(cropId, district)
                : benchmarkService.getBenchmark(cropId, district, state, market));
    }

    @GetMapping("/api/crops")
    public ResponseEntity<List<CropCatalog>> crops(@RequestParam(required = false) Long categoryId) {
        return ResponseEntity.ok(catalogService.listActiveCrops(categoryId));
    }

    private String roleFromToken(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Unauthorized");
        }
        try {
            Claims claims = jwtService.parseClaims(authorization.substring(7));
            return String.valueOf(claims.get("role"));
        } catch (RuntimeException exception) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Unauthorized");
        }
    }
}