package com.farmeragri.service;

import com.farmeragri.dto.UserLocationResponse;
import com.farmeragri.entity.FarmerUser;
import com.farmeragri.entity.PublicUser;
import com.farmeragri.entity.Rider;
import com.farmeragri.entity.UserLocation;
import com.farmeragri.exception.ApiException;
import com.farmeragri.repository.AdminUserRepository;
import com.farmeragri.repository.FarmerUserRepository;
import com.farmeragri.repository.PublicUserRepository;
import com.farmeragri.repository.RiderRepository;
import com.farmeragri.repository.UserLocationRepository;
import com.farmeragri.security.JwtService;
import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class LocationServiceImpl implements LocationService {

    private static final BigDecimal MAX_LATITUDE = BigDecimal.valueOf(90);
    private static final BigDecimal MAX_LONGITUDE = BigDecimal.valueOf(180);

    private final UserLocationRepository locationRepository;
    private final FarmerUserRepository farmerRepository;
    private final PublicUserRepository publicUserRepository;
    private final RiderRepository riderRepository;
    private final AdminUserRepository adminRepository;
    private final JwtService jwtService;

    @Override
    @Transactional
    public UserLocationResponse saveRegistrationLocation(String role, Long userId,
                                                         BigDecimal latitude, BigDecimal longitude) {
        if (latitude == null && longitude == null) {
            return null;
        }
        validateCoordinates(latitude, longitude);
        String normalizedRole = normalizeRole(role);
        ensureOwnerExists(normalizedRole, userId);
        return persist(normalizedRole, userId, latitude, longitude);
    }

    @Override
    @Transactional
    public UserLocationResponse updateAuthenticatedLocation(String authorization,
                                                            BigDecimal latitude, BigDecimal longitude) {
        Claims claims = claimsFromAuthorization(authorization);
        String role = normalizeRole(String.valueOf(claims.get("role")));
        Long userId = Long.valueOf(String.valueOf(claims.get("userId")));
        validateCoordinates(latitude, longitude);
        ensureOwnerExists(role, userId);
        return persist(role, userId, latitude, longitude);
    }

    @Override
    @Transactional(readOnly = true)
    public UserLocationResponse getAuthenticatedLocation(String authorization) {
        Claims claims = claimsFromAuthorization(authorization);
        String role = normalizeRole(String.valueOf(claims.get("role")));
        Long userId = Long.valueOf(String.valueOf(claims.get("userId")));
        return locationRepository.findByUserRoleAndUserId(role, userId)
                .map(this::toResponse)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Location has not been provided"));
    }

    private UserLocationResponse persist(String role, Long userId, BigDecimal latitude, BigDecimal longitude) {
        UserLocation location = locationRepository.findByUserRoleAndUserId(role, userId)
                .orElseGet(UserLocation::new);
        location.setUserRole(role);
        location.setUserId(userId);
        location.setLatitude(latitude);
        location.setLongitude(longitude);
        location = locationRepository.save(location);
        mirrorForExistingRouting(role, userId, latitude, longitude);
        return toResponse(location);
    }

    private void mirrorForExistingRouting(String role, Long userId, BigDecimal latitude, BigDecimal longitude) {
        switch (role) {
            case "FARMER" -> farmerRepository.findById(userId).ifPresent(user -> {
                user.setLatitude(latitude.doubleValue());
                user.setLongitude(longitude.doubleValue());
                farmerRepository.save(user);
            });
            case "VENDOR" -> publicUserRepository.findById(userId).ifPresent(user -> {
                user.setLatitude(latitude.doubleValue());
                user.setLongitude(longitude.doubleValue());
                publicUserRepository.save(user);
            });
            case "RIDER" -> riderRepository.findById(userId).ifPresent(user -> {
                user.setLatitude(latitude.doubleValue());
                user.setLongitude(longitude.doubleValue());
                riderRepository.save(user);
            });
            case "ADMIN" -> { }
            default -> throw new ApiException(HttpStatus.FORBIDDEN, "Unsupported account role");
        }
    }

    private void ensureOwnerExists(String role, Long userId) {
        boolean exists = switch (role) {
            case "FARMER" -> farmerRepository.existsById(userId);
            case "VENDOR" -> publicUserRepository.existsById(userId);
            case "RIDER" -> riderRepository.existsById(userId);
            case "ADMIN" -> adminRepository.existsById(userId);
            default -> false;
        };
        if (!exists) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Account not found");
        }
    }

    private void validateCoordinates(BigDecimal latitude, BigDecimal longitude) {
        if (latitude == null || longitude == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Latitude and longitude must be provided together");
        }
        if (latitude.compareTo(MAX_LATITUDE) > 0 || latitude.compareTo(MAX_LATITUDE.negate()) < 0
                || longitude.compareTo(MAX_LONGITUDE) > 0 || longitude.compareTo(MAX_LONGITUDE.negate()) < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Coordinates are outside valid latitude/longitude ranges");
        }
    }

    private String normalizeRole(String role) {
        return switch (role == null ? "" : role.trim().toUpperCase(Locale.ROOT)) {
            case "PUBLIC", "VENDOR" -> "VENDOR";
            case "DELIVERY", "RIDER" -> "RIDER";
            case "FARMER", "ADMIN" -> role.trim().toUpperCase(Locale.ROOT);
            default -> throw new ApiException(HttpStatus.FORBIDDEN, "Unsupported account role");
        };
    }

    private Claims claimsFromAuthorization(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Unauthorized");
        }
        try {
            return jwtService.parseClaims(authorization.substring(7));
        } catch (RuntimeException exception) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Unauthorized");
        }
    }

    private UserLocationResponse toResponse(UserLocation location) {
        return new UserLocationResponse(location.getUserRole(), location.getUserId(),
                location.getLatitude(), location.getLongitude(), location.getUpdatedAt());
    }
}