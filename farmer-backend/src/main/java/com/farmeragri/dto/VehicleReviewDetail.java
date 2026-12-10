package com.farmeragri.dto;

import java.math.BigDecimal;

public record VehicleReviewDetail(String vehicleType, String registrationNumber,
                                  BigDecimal maxPayloadKg, boolean verified) {
}