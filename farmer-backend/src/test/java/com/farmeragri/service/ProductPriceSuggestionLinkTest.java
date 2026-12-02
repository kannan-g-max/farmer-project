package com.farmeragri.service;

import com.farmeragri.dto.FileUploadResponse;
import com.farmeragri.entity.FarmerUser;
import com.farmeragri.entity.Product;
import com.farmeragri.repository.FarmerUserRepository;
import com.farmeragri.repository.ProductRepository;
import com.farmeragri.repository.PublicUserRepository;
import com.farmeragri.security.JwtService;
import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.util.Optional;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ProductPriceSuggestionLinkTest {

    @Test
    void uploadLinksCropAndLogsFarmerChosenPerKgPrice() {
        ProductRepository products = mock(ProductRepository.class);
        FarmerUserRepository farmers = mock(FarmerUserRepository.class);
        PublicUserRepository vendors = mock(PublicUserRepository.class);
        FileStorageService files = mock(FileStorageService.class);
        JwtService jwtService = mock(JwtService.class);
        AccountApprovalService approval = mock(AccountApprovalService.class);
        PriceSuggestionService suggestions = mock(PriceSuggestionService.class);
        Claims claims = mock(Claims.class);
        when(jwtService.parseClaims("token")).thenReturn(claims);
        when(claims.get("role")).thenReturn("FARMER");
        when(claims.get("userId")).thenReturn("7");
        FarmerUser farmer = FarmerUser.builder().id(7L).name("Test Farmer").district("Madurai").status("APPROVED").build();
        when(farmers.findById(7L)).thenReturn(Optional.of(farmer));
        when(files.storeImage(any())).thenReturn(FileUploadResponse.builder().fileUrl("/uploads/test.jpg").build());
        AtomicReference<Product> persisted = new AtomicReference<>();
        when(products.save(any(Product.class))).thenAnswer(invocation -> {
            Product product = invocation.getArgument(0);
            product.setId(41L);
            persisted.set(product);
            return product;
        });
        ProductService service = new ProductService(products, farmers, vendors, files, jwtService, approval, suggestions);

        service.uploadProduct("Bearer token",
                new MockMultipartFile("file", "test.jpg", "image/jpeg", new byte[]{1}),
                "Tomato", 8.0, "kg", 17.25, "Vegetables", "Fresh", 3L, 19L);

        verify(suggestions).linkListingPrice(19L, 7L, 41L, 3L, "Madurai",
                new java.math.BigDecimal("8.0"), new java.math.BigDecimal("17.25"));
        assertEquals(3L, persisted.get().getCropId());
        assertEquals(17.25, persisted.get().getPrice());
    }
}