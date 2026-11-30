package com.farmeragri.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public record RegistrationReviewDetail(Long id, String role, String identifier,
                                       String status, String rejectionReason,
                                       String reviewedBy, LocalDateTime reviewedAt,
                                       Map<String, Object> details,
                                       List<DocumentResponse> documents,
                                       VehicleReviewDetail vehicle) {
}