package com.farmeragri.dto;

import lombok.Getter;
import lombok.Setter;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;

@Getter
@Setter
public class FarmerRegistrationRequest {
    private String name;
    private String phone;
    private String email;
    private String password;
    private String district;
    private String village;
    private BigDecimal latitude;
    private BigDecimal longitude;
    private MultipartFile idProof;
}