package com.farmeragri.service;

import com.farmeragri.entity.FarmerUser;
import com.farmeragri.entity.UserLocation;
import com.farmeragri.repository.AdminUserRepository;
import com.farmeragri.repository.FarmerUserRepository;
import com.farmeragri.repository.PublicUserRepository;
import com.farmeragri.repository.RiderRepository;
import com.farmeragri.repository.UserLocationRepository;
import com.farmeragri.security.JwtService;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class LocationServiceImplTest {

    @Test
    void storesDecimalLocationAgainstTheSavedFarmerAndMirrorsRoutingCoordinates() {
        UserLocationRepository locations = mock(UserLocationRepository.class);
        FarmerUserRepository farmers = mock(FarmerUserRepository.class);
        PublicUserRepository publicUsers = mock(PublicUserRepository.class);
        RiderRepository riders = mock(RiderRepository.class);
        AdminUserRepository admins = mock(AdminUserRepository.class);
        JwtService jwtService = mock(JwtService.class);
        FarmerUser farmer = FarmerUser.builder().id(41L).status("PENDING").build();
        when(farmers.existsById(41L)).thenReturn(true);
        when(farmers.findById(41L)).thenReturn(Optional.of(farmer));
        when(locations.findByUserRoleAndUserId("FARMER", 41L)).thenReturn(Optional.empty());
        when(locations.save(any(UserLocation.class))).thenAnswer(invocation -> invocation.getArgument(0));
        LocationServiceImpl service = new LocationServiceImpl(locations, farmers, publicUsers, riders, admins, jwtService);
        BigDecimal latitude = new BigDecimal("9.925201");
        BigDecimal longitude = new BigDecimal("78.119775");

        var saved = service.saveRegistrationLocation("FARMER", 41L, latitude, longitude);

        assertEquals("FARMER", saved.role());
        assertEquals(41L, saved.userId());
        assertEquals(latitude, saved.latitude());
        assertEquals(longitude, saved.longitude());
        assertEquals(latitude.doubleValue(), farmer.getLatitude());
        assertEquals(longitude.doubleValue(), farmer.getLongitude());
        verify(locations).save(any(UserLocation.class));
    }
}