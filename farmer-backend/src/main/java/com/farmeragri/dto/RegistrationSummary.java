package com.farmeragri.dto;

import java.time.LocalDateTime;

public record RegistrationSummary(Long id, String role, String identifier, String name,
                                  String email, String phone, String status,
                                  LocalDateTime createdAt) {
}