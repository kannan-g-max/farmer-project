package com.farmeragri.dto;

import lombok.Getter;
import lombok.Setter;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;

@Getter
@Setter
public class VendorRegistrationRequest {
    private String shopName;
    private String shopAddress;
    private String phone;
    private String email;
    private String password;
    private String gstin;
    private BigDecimal latitude;
    private BigDecimal longitude;
    private MultipartFile shopDocument;
}