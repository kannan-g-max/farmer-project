package com.farmeragri.dto;

import com.farmeragri.entity.VehicleType;
import lombok.Getter;
import lombok.Setter;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
public class RiderRegistrationRequest {
    private String name;
    private String phone;
    private String email;
    private String password;
    private String drivingLicenceNumber;
    private LocalDate licenceExpiry;
    private MultipartFile licencePhoto;
    private VehicleType vehicleType;
    private String vehicleRegistrationNumber;
    private BigDecimal maxPayloadKg;
    private MultipartFile rcPhoto;
    private BigDecimal latitude;
    private BigDecimal longitude;
}