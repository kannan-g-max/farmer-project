package com.farmeragri.service;

import com.farmeragri.dto.RiderRegistrationRequest;
import com.farmeragri.dto.VendorRegistrationRequest;
import com.farmeragri.exception.ApiException;
import com.farmeragri.repository.AdminUserRepository;
import com.farmeragri.repository.FarmerUserRepository;
import com.farmeragri.repository.MandiMarketRepository;
import com.farmeragri.repository.PublicUserRepository;
import com.farmeragri.repository.RiderRepository;
import com.farmeragri.repository.RiderVehicleRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RegistrationServiceTest {

    @Mock private FarmerUserRepository farmerRepository;
    @Mock private PublicUserRepository publicUserRepository;
    @Mock private RiderRepository riderRepository;
    @Mock private AdminUserRepository adminRepository;
    @Mock private RiderVehicleRepository vehicleRepository;
    @Mock private MandiMarketRepository marketRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private PrivateDocumentService documentService;
    @Mock private LocationService locationService;

    private RegistrationService registrationService;

    @BeforeEach
    void setUp() {
        registrationService = new RegistrationService(farmerRepository, publicUserRepository, riderRepository,
            adminRepository, vehicleRepository, marketRepository, passwordEncoder, documentService, locationService);
    }

    @Test
    void rejectsExpiredRiderLicence() {
        RiderRegistrationRequest request = new RiderRegistrationRequest();
        request.setName("Rider Name");
        request.setPhone("9876543210");
        request.setEmail("rider@example.com");
        request.setPassword("strong-password");
        request.setDrivingLicenceNumber("TN0120220001234");
        request.setLicenceExpiry(LocalDate.now().minusDays(1));

        ApiException exception = assertThrows(ApiException.class, () -> registrationService.registerRider(request));

        assertEquals("Driving licence expiry must be in the future", exception.getMessage());
        verify(riderRepository, never()).save(org.mockito.ArgumentMatchers.any());
    }

    @Test
    void rejectsDuplicateEmailAcrossRegistrationRoles() {
        VendorRegistrationRequest request = new VendorRegistrationRequest();
        request.setShopName("Farm Supply Shop");
        request.setShopAddress("Market Road");
        request.setPhone("9876543210");
        request.setEmail("vendor@example.com");
        request.setPassword("strong-password");
        when(farmerRepository.findByEmailIgnoreCase("vendor@example.com")).thenReturn(Optional.empty());
        when(publicUserRepository.existsByEmailIgnoreCase("vendor@example.com")).thenReturn(true);

        ApiException exception = assertThrows(ApiException.class, () -> registrationService.registerVendor(request));

        assertEquals("Email is already registered", exception.getMessage());
        verify(publicUserRepository, never()).save(org.mockito.ArgumentMatchers.any());
    }
}