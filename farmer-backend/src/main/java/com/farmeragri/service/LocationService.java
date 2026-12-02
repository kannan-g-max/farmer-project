package com.farmeragri.service;

import com.farmeragri.dto.UserLocationResponse;

import java.math.BigDecimal;

public interface LocationService {
    UserLocationResponse saveRegistrationLocation(String role, Long userId, BigDecimal latitude, BigDecimal longitude);
    UserLocationResponse updateAuthenticatedLocation(String authorization, BigDecimal latitude, BigDecimal longitude);
    UserLocationResponse getAuthenticatedLocation(String authorization);
}