package com.farmeragri.service;

import com.farmeragri.dto.DocumentResponse;
import com.farmeragri.dto.RegistrationReviewDetail;
import com.farmeragri.dto.RegistrationSummary;
import com.farmeragri.dto.ReviewChecklist;
import com.farmeragri.dto.VehicleReviewDetail;
import com.farmeragri.entity.FarmerUser;
import com.farmeragri.entity.PublicUser;
import com.farmeragri.entity.Rider;
import com.farmeragri.entity.RiderVehicle;
import com.farmeragri.exception.ApiException;
import com.farmeragri.repository.FarmerUserRepository;
import com.farmeragri.repository.PublicUserRepository;
import com.farmeragri.repository.RiderRepository;
import com.farmeragri.repository.RiderVehicleRepository;
import com.farmeragri.security.JwtService;
import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class RegistrationAdminService {

    private final FarmerUserRepository farmerRepository;
    private final PublicUserRepository publicUserRepository;
    private final RiderRepository riderRepository;
    private final RiderVehicleRepository vehicleRepository;
    private final PrivateDocumentService documentService;
    private final JwtService jwtService;

    public List<RegistrationSummary> pending(String role, String authorization) {
        requireAdmin(authorization);
        List<RegistrationSummary> results = new ArrayList<>();
        if (role == null || role.equalsIgnoreCase("FARMER")) {
            farmerRepository.findByStatusOrderByCreatedAtAsc("PENDING").stream()
                    .map(this::summary)
                    .forEach(results::add);
        }
        if (role == null || role.equalsIgnoreCase("VENDOR") || role.equalsIgnoreCase("PUBLIC")) {
            publicUserRepository.findByStatusOrderByCreatedAtAsc("PENDING").stream()
                    .filter(user -> user.getShopName() != null)
                    .map(this::summary)
                    .forEach(results::add);
        }
        if (role == null || role.equalsIgnoreCase("RIDER") || role.equalsIgnoreCase("DELIVERY")) {
            riderRepository.findByStatusOrderByCreatedAtAsc("PENDING").stream()
                    .map(this::summary)
                    .forEach(results::add);
        }
        return results;
    }

    public RegistrationReviewDetail detail(String role, Long id, String authorization) {
        requireAdmin(authorization);
        return switch (normalizeRole(role)) {
            case "FARMER" -> farmerDetail(farmerRepository.findById(id)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Registration not found")));
            case "VENDOR" -> vendorDetail(publicUserRepository.findById(id)
                    .filter(user -> user.getShopName() != null)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Registration not found")));
            case "RIDER" -> riderDetail(riderRepository.findById(id)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Registration not found")));
            default -> throw new ApiException(HttpStatus.BAD_REQUEST, "Unsupported registration role");
        };
    }

    @Transactional
    public RegistrationReviewDetail approve(String role, Long id, ReviewChecklist checklist, String authorization) {
        String reviewer = requireAdmin(authorization);
        String normalizedRole = normalizeRole(role);
        ReviewChecklist checks = checklist == null ? new ReviewChecklist(false, false, false, false) : checklist;
        LocalDateTime reviewedAt = LocalDateTime.now();
        switch (normalizedRole) {
            case "FARMER" -> {
                FarmerUser farmer = farmerRepository.findById(id)
                        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Registration not found"));
                requirePending(farmer.getStatus());
                requireChecks(checks.nameMatches(), checks.documentValid());
                farmer.setStatus("APPROVED");
                farmer.setReviewedBy(reviewer);
                farmer.setReviewedAt(reviewedAt);
                farmer.setRejectionReason(null);
                farmerRepository.save(farmer);
            }
            case "VENDOR" -> {
                PublicUser vendor = publicUserRepository.findById(id)
                        .filter(user -> user.getShopName() != null)
                        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Registration not found"));
                requirePending(vendor.getStatus());
                requireChecks(checks.nameMatches(), checks.documentValid());
                vendor.setStatus("APPROVED");
                vendor.setReviewedBy(reviewer);
                vendor.setReviewedAt(reviewedAt);
                vendor.setRejectionReason(null);
                publicUserRepository.save(vendor);
            }
            case "RIDER" -> {
                Rider rider = riderRepository.findById(id)
                        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Registration not found"));
                requirePending(rider.getStatus());
                requireChecks(checks.nameMatches(), checks.documentValid());
                if (!checks.licenceNotExpired() || rider.getLicenceExpiry() == null
                        || !rider.getLicenceExpiry().isAfter(LocalDate.now())) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "Confirm that the driving licence is valid and unexpired");
                }
                if (!checks.vehicleNumberMatches()) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "Confirm that the vehicle number matches the RC");
                }
                RiderVehicle vehicle = vehicleRepository.findByRiderId(id)
                        .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Rider vehicle details are missing"));
                vehicle.setVerified(true);
                vehicle.setVerifiedBy(reviewer);
                vehicle.setVerifiedAt(reviewedAt);
                vehicleRepository.save(vehicle);
                rider.setStatus("APPROVED");
                rider.setReviewedBy(reviewer);
                rider.setReviewedAt(reviewedAt);
                rider.setRejectionReason(null);
                riderRepository.save(rider);
            }
            default -> throw new ApiException(HttpStatus.BAD_REQUEST, "Unsupported registration role");
        }
        return detail(normalizedRole, id, authorization);
    }

    @Transactional
    public RegistrationReviewDetail reject(String role, Long id, String reason, String authorization) {
        String reviewer = requireAdmin(authorization);
        if (!StringUtils.hasText(reason)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "A rejection reason is required");
        }
        LocalDateTime reviewedAt = LocalDateTime.now();
        switch (normalizeRole(role)) {
            case "FARMER" -> {
                FarmerUser farmer = farmerRepository.findById(id)
                        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Registration not found"));
                requirePending(farmer.getStatus());
                farmer.setStatus("REJECTED");
                farmer.setRejectionReason(reason.trim());
                farmer.setReviewedBy(reviewer);
                farmer.setReviewedAt(reviewedAt);
                farmerRepository.save(farmer);
            }
            case "VENDOR" -> {
                PublicUser vendor = publicUserRepository.findById(id)
                        .filter(user -> user.getShopName() != null)
                        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Registration not found"));
                requirePending(vendor.getStatus());
                vendor.setStatus("REJECTED");
                vendor.setRejectionReason(reason.trim());
                vendor.setReviewedBy(reviewer);
                vendor.setReviewedAt(reviewedAt);
                publicUserRepository.save(vendor);
            }
            case "RIDER" -> {
                Rider rider = riderRepository.findById(id)
                        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Registration not found"));
                requirePending(rider.getStatus());
                rider.setStatus("REJECTED");
                rider.setRejectionReason(reason.trim());
                rider.setReviewedBy(reviewer);
                rider.setReviewedAt(reviewedAt);
                riderRepository.save(rider);
            }
            default -> throw new ApiException(HttpStatus.BAD_REQUEST, "Unsupported registration role");
        }
        return detail(normalizeRole(role), id, authorization);
    }

    private RegistrationReviewDetail farmerDetail(FarmerUser farmer) {
        Map<String, Object> details = new LinkedHashMap<>();
        details.put("name", farmer.getName());
        details.put("phone", farmer.getPhone());
        details.put("email", farmer.getEmail());
        details.put("district", farmer.getDistrict());
        details.put("village", farmer.getVillage());
        return reviewDetail(farmer.getId(), "FARMER", farmer.getFarmerId(), farmer.getStatus(),
                farmer.getRejectionReason(), farmer.getReviewedBy(), farmer.getReviewedAt(), details,
                documentService.listForOwner("FARMER", farmer.getId()), null);
    }

    private RegistrationReviewDetail vendorDetail(PublicUser vendor) {
        Map<String, Object> details = new LinkedHashMap<>();
        details.put("shopName", vendor.getShopName());
        details.put("shopAddress", vendor.getShopAddress());
        details.put("phone", vendor.getPhone());
        details.put("email", vendor.getEmail());
        details.put("gstin", vendor.getGstin());
        return reviewDetail(vendor.getId(), "VENDOR", vendor.getEmail(), vendor.getStatus(),
                vendor.getRejectionReason(), vendor.getReviewedBy(), vendor.getReviewedAt(), details,
                documentService.listForOwner("PUBLIC", vendor.getId()), null);
    }

    private RegistrationReviewDetail riderDetail(Rider rider) {
        Map<String, Object> details = new LinkedHashMap<>();
        details.put("name", rider.getName());
        details.put("phone", rider.getPhone());
        details.put("email", rider.getEmail());
        details.put("drivingLicenceNumber", rider.getDrivingLicenceNumber());
        details.put("licenceExpiry", rider.getLicenceExpiry());
        RiderVehicle vehicle = vehicleRepository.findByRiderId(rider.getId()).orElse(null);
        VehicleReviewDetail vehicleDetails = vehicle == null ? null : new VehicleReviewDetail(
                vehicle.getVehicleType().name(), vehicle.getRegistrationNumber(), vehicle.getMaxPayloadKg(),
                Boolean.TRUE.equals(vehicle.getVerified()));
        return reviewDetail(rider.getId(), "RIDER", rider.getRiderId(), rider.getStatus(),
                rider.getRejectionReason(), rider.getReviewedBy(), rider.getReviewedAt(), details,
                documentService.listForOwner("DELIVERY", rider.getId()), vehicleDetails);
    }

    private RegistrationReviewDetail reviewDetail(Long id, String role, String identifier, String status,
                                                   String reason, String reviewer, LocalDateTime reviewedAt,
                                                   Map<String, Object> details, List<DocumentResponse> documents,
                                                   VehicleReviewDetail vehicle) {
        return new RegistrationReviewDetail(id, role, identifier, status, reason, reviewer, reviewedAt,
                details, documents, vehicle);
    }

    private RegistrationSummary summary(FarmerUser farmer) {
        return new RegistrationSummary(farmer.getId(), "FARMER", farmer.getFarmerId(), farmer.getName(),
                farmer.getEmail(), farmer.getPhone(), farmer.getStatus(), farmer.getCreatedAt());
    }

    private RegistrationSummary summary(PublicUser vendor) {
        return new RegistrationSummary(vendor.getId(), "VENDOR", vendor.getEmail(), vendor.getShopName(),
                vendor.getEmail(), vendor.getPhone(), vendor.getStatus(), vendor.getCreatedAt());
    }

    private RegistrationSummary summary(Rider rider) {
        return new RegistrationSummary(rider.getId(), "RIDER", rider.getRiderId(), rider.getName(),
                rider.getEmail(), rider.getPhone(), rider.getStatus(), rider.getCreatedAt());
    }

    private String requireAdmin(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Unauthorized");
        }
        Claims claims;
        try {
            claims = jwtService.parseClaims(authorization.substring(7));
        } catch (RuntimeException exception) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Unauthorized");
        }
        if (!"ADMIN".equals(String.valueOf(claims.get("role")))) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Forbidden");
        }
        return claims.getSubject();
    }

    private void requirePending(String status) {
        if (!"PENDING".equalsIgnoreCase(status)) {
            throw new ApiException(HttpStatus.CONFLICT, "Registration has already been reviewed");
        }
    }

    private void requireChecks(boolean nameMatches, boolean documentValid) {
        if (!nameMatches || !documentValid) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Confirm the applicant name and document validity before approval");
        }
    }

    private String normalizeRole(String role) {
        return switch (role == null ? "" : role.trim().toUpperCase(Locale.ROOT)) {
            case "PUBLIC", "VENDOR" -> "VENDOR";
            case "DELIVERY", "RIDER" -> "RIDER";
            case "FARMER" -> "FARMER";
            default -> role == null ? "" : role.trim().toUpperCase(Locale.ROOT);
        };
    }
}