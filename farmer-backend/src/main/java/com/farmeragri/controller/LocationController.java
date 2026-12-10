package com.farmeragri.controller;

import com.farmeragri.dto.UserLocationRequest;
import com.farmeragri.dto.UserLocationResponse;
import com.farmeragri.service.LocationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/location/me")
@RequiredArgsConstructor
public class LocationController {

    private final LocationService locationService;

    @GetMapping
    public ResponseEntity<UserLocationResponse> getLocation(
            @RequestHeader("Authorization") String authorization) {
        return ResponseEntity.ok(locationService.getAuthenticatedLocation(authorization));
    }

    @PutMapping
    public ResponseEntity<UserLocationResponse> updateLocation(
            @RequestHeader("Authorization") String authorization,
            @Valid @RequestBody UserLocationRequest request) {
        return ResponseEntity.ok(locationService.updateAuthenticatedLocation(
                authorization, request.latitude(), request.longitude()));
    }
}