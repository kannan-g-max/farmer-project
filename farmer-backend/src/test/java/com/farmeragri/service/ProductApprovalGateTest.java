package com.farmeragri.service;

import com.farmeragri.entity.FarmerUser;
import com.farmeragri.exception.ApiException;
import com.farmeragri.repository.FarmerUserRepository;
import com.farmeragri.repository.ProductRepository;
import com.farmeragri.repository.PublicUserRepository;
import com.farmeragri.repository.RiderRepository;
import com.farmeragri.security.JwtService;
import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ProductApprovalGateTest {

    @Test
    void pendingFarmerCannotCreateListing() {
        ProductRepository products = mock(ProductRepository.class);
        FarmerUserRepository farmers = mock(FarmerUserRepository.class);
        PublicUserRepository users = mock(PublicUserRepository.class);
        RiderRepository riders = mock(RiderRepository.class);
        FileStorageService fileStorage = mock(FileStorageService.class);
        JwtService jwtService = mock(JwtService.class);
        PriceSuggestionService priceSuggestionService = mock(PriceSuggestionService.class);
        Claims claims = mock(Claims.class);
        when(jwtService.parseClaims("token")).thenReturn(claims);
        when(claims.get("role")).thenReturn("FARMER");
        when(claims.get("userId")).thenReturn("17");
        FarmerUser pendingFarmer = FarmerUser.builder().id(17L).status("PENDING").build();
        when(farmers.findById(17L)).thenReturn(Optional.of(pendingFarmer));
        AccountApprovalService approvalService = new AccountApprovalService(farmers, users, riders);
        ProductService productService = new ProductService(products, farmers, users, fileStorage, jwtService,
            approvalService, priceSuggestionService);

        ApiException exception = assertThrows(ApiException.class, () -> productService.uploadProduct(
                "Bearer token",
                new MockMultipartFile("file", "proof.jpg", "image/jpeg", new byte[]{1}),
                "Tomato", 2.0, "kg", 10.0, "Vegetables", "Fresh"));

        assertEquals(403, exception.getStatus().value());
        verify(fileStorage, never()).storeImage(org.mockito.ArgumentMatchers.any());
        verify(products, never()).save(org.mockito.ArgumentMatchers.any());
    }
}