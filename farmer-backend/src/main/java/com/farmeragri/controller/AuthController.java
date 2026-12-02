package com.farmeragri.controller;

import com.farmeragri.dto.FarmerSigninRequest;
import com.farmeragri.dto.AdminSigninRequest;
import com.farmeragri.dto.PublicSigninRequest;
import com.farmeragri.dto.SigninResponse;
import com.farmeragri.dto.RegistrationResponse;
import com.farmeragri.dto.FarmerRegistrationRequest;
import com.farmeragri.dto.VendorRegistrationRequest;
import com.farmeragri.dto.RiderRegistrationRequest;
import com.farmeragri.service.AuthService;
import com.farmeragri.service.RegistrationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final RegistrationService registrationService;

    @GetMapping("/api/registration/districts")
    public ResponseEntity<java.util.List<String>> districts() {
        return ResponseEntity.ok(registrationService.districts());
    }

    @PostMapping(value = "/api/farmer/register", consumes = "multipart/form-data")
    public ResponseEntity<RegistrationResponse> registerFarmer(@ModelAttribute FarmerRegistrationRequest request) {
        return ResponseEntity.status(201).body(registrationService.registerFarmer(request));
    }

    @PostMapping(value = "/api/public/register", consumes = "multipart/form-data")
    public ResponseEntity<RegistrationResponse> registerVendor(@ModelAttribute VendorRegistrationRequest request) {
        return ResponseEntity.status(201).body(registrationService.registerVendor(request));
    }

    @PostMapping(value = "/api/rider/register", consumes = "multipart/form-data")
    public ResponseEntity<RegistrationResponse> registerRider(@ModelAttribute RiderRegistrationRequest request) {
        return ResponseEntity.status(201).body(registrationService.registerRider(request));
    }

    @PostMapping("/api/farmer/signin")
    public ResponseEntity<SigninResponse> farmerSignin(@Valid @RequestBody FarmerSigninRequest request) {
        return ResponseEntity.ok(authService.signinFarmer(request));
    }

    @PostMapping("/api/public/signin")
    public ResponseEntity<SigninResponse> publicSignin(@Valid @RequestBody PublicSigninRequest request) {
        return ResponseEntity.ok(authService.signinPublic(request));
    }

    @PostMapping("/api/rider/signin")
    public ResponseEntity<SigninResponse> riderSignin(@Valid @RequestBody com.farmeragri.dto.RiderSigninRequest request) {
        return ResponseEntity.ok(authService.signinRider(request));
    }

    @PostMapping("/api/admin/signin")
    public ResponseEntity<SigninResponse> adminSignin(@Valid @RequestBody AdminSigninRequest request) {
        return ResponseEntity.ok(authService.signinAdmin(request));
    }
}
