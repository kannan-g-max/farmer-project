package com.farmeragri.dto;

import jakarta.validation.constraints.NotBlank;

public record RejectRegistrationRequest(@NotBlank String reason) {
}