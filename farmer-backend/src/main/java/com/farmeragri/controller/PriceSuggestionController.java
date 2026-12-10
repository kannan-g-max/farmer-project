package com.farmeragri.controller;

import com.farmeragri.dto.PriceSuggestionResponse;
import com.farmeragri.exception.ApiException;
import com.farmeragri.security.JwtService;
import com.farmeragri.service.AccountApprovalService;
import com.farmeragri.service.PriceSuggestionService;
import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@RestController
@RequiredArgsConstructor
public class PriceSuggestionController {

    private final PriceSuggestionService suggestionService;
    private final AccountApprovalService accountApprovalService;
    private final JwtService jwtService;

    @GetMapping("/api/price/suggestion")
    public ResponseEntity<PriceSuggestionResponse> suggestion(
            @RequestParam Long cropId,
            @RequestParam String district,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String market,
            @RequestParam(defaultValue = "1") BigDecimal quantityKg,
            @RequestHeader("Authorization") String authorization) {
        Claims claims = parseClaims(authorization);
        if (!"FARMER".equals(String.valueOf(claims.get("role")))) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only farmers can request listing suggestions");
        }
        Long farmerId = Long.valueOf(String.valueOf(claims.get("userId")));
        accountApprovalService.requireApproved("FARMER", farmerId);
        if (quantityKg.signum() <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Quantity in kilograms must be greater than zero");
        }
        return ResponseEntity.ok(suggestionService.suggestForFarmer(
                farmerId, cropId, district, state, market, quantityKg, LocalDateTime.now()));
    }

    private Claims parseClaims(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Unauthorized");
        }
        try {
            return jwtService.parseClaims(authorization.substring(7));
        } catch (RuntimeException exception) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Unauthorized");
        }
    }
}