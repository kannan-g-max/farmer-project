package com.farmeragri.controller;

import com.farmeragri.entity.CropCatalog;
import com.farmeragri.entity.FarmerUser;
import com.farmeragri.entity.MandiPriceDaily;
import com.farmeragri.entity.PriceSuggestionLog;
import com.farmeragri.repository.CropCatalogRepository;
import com.farmeragri.repository.FarmerUserRepository;
import com.farmeragri.repository.MandiPriceDailyRepository;
import com.farmeragri.repository.PriceSuggestionLogRepository;
import com.farmeragri.security.JwtService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(classes = com.example.farmer_backend.FarmerBackendApplication.class)
@AutoConfigureMockMvc
@Transactional
class PriceSuggestionIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private FarmerUserRepository farmerUserRepository;

    @Autowired
    private CropCatalogRepository cropCatalogRepository;

    @Autowired
    private MandiPriceDailyRepository mandiPriceDailyRepository;

    @Autowired
    private PriceSuggestionLogRepository logRepository;

    @Test
    void suggestionAndBenchmarkEnforceRolesAndLinkListingPrice() throws Exception {
        FarmerUser approvedFarmer = farmerUserRepository.findByFarmerId("FARM001").orElseThrow();
        FarmerUser pendingFarmer = farmerUserRepository.save(FarmerUser.builder()
                .farmerId("FARM_PENDING_TEST")
                .name("Pending Farmer")
                .password("encoded")
                .role("FARMER")
                .status("PENDING")
                .district("Madurai")
                .build());

        CropCatalog crop = cropCatalogRepository.findAll().stream()
                .filter(item -> "Tomato".equalsIgnoreCase(item.getName()))
                .findFirst()
                .orElseThrow();
        crop.setAgmarknetCommodity("Tomato");
        crop.setMinPricePerKg(new BigDecimal("10.00"));
        crop.setShelfLifeHours(72);
        crop = cropCatalogRepository.save(crop);

        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        MandiPriceDaily price = new MandiPriceDaily();
        price.setState("Tamil Nadu");
        price.setDistrict("Madurai");
        price.setMarket("Madurai Test Market");
        price.setCommodity("Tomato");
        price.setVariety("Local");
        price.setGrade("FAQ");
        price.setArrivalDate(today);
        price.setMinPriceQuintal(new BigDecimal("1500.00"));
        price.setMaxPriceQuintal(new BigDecimal("3500.00"));
        price.setModalPriceQuintal(new BigDecimal("2500.00"));
        price.setPulledAt(LocalDateTime.now());
        mandiPriceDailyRepository.save(price);

        String farmerToken = jwtService.generateToken(approvedFarmer.getFarmerId(), approvedFarmer.getId(), "FARMER");
        String pendingToken = jwtService.generateToken(pendingFarmer.getFarmerId(), pendingFarmer.getId(), "FARMER");
        String vendorToken = jwtService.generateToken("public@example.com", 1L, "PUBLIC");

        mockMvc.perform(get("/api/price/suggestion")
                        .param("cropId", String.valueOf(crop.getId()))
                        .param("district", "Madurai")
                        .param("quantityKg", "12"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/price/suggestion")
                        .param("cropId", String.valueOf(crop.getId()))
                        .param("district", "Madurai")
                        .param("quantityKg", "12")
                        .header("Authorization", "Bearer " + vendorToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/price/suggestion")
                        .param("cropId", String.valueOf(crop.getId()))
                        .param("district", "Madurai")
                        .param("quantityKg", "12")
                        .header("Authorization", "Bearer " + pendingToken))
                .andExpect(status().isForbidden());

        String suggestionBody = mockMvc.perform(get("/api/price/suggestion")
                        .param("cropId", String.valueOf(crop.getId()))
                        .param("district", "Madurai")
                        .param("quantityKg", "12")
                        .header("Authorization", "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.noData").value(false))
                .andExpect(jsonPath("$.modalPerKg").value(25.0))
                .andExpect(jsonPath("$.suggestedPerKg").value(25.0))
                .andExpect(jsonPath("$.benchmarkLevel").value("TODAY"))
                .andReturn()
                .getResponse()
                .getContentAsString();

        String suggestionId = suggestionBody.replaceAll(".*\"suggestionId\":(\\d+).*", "$1");

        mockMvc.perform(get("/api/price/benchmark")
                        .param("cropId", String.valueOf(crop.getId()))
                        .param("district", "Madurai")
                        .header("Authorization", "Bearer " + farmerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/price/benchmark")
                        .param("cropId", String.valueOf(crop.getId()))
                        .param("district", "Madurai")
                        .header("Authorization", "Bearer " + vendorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.noData").value(false))
                .andExpect(jsonPath("$.modalPerKg").value(25.0));

        MockMultipartFile file = new MockMultipartFile(
                "file", "tomato.jpg", "image/jpeg", "img".getBytes());

        mockMvc.perform(multipart("/api/products/upload")
                        .file(file)
                        .param("name", "Fresh Tomatoes")
                        .param("quantity", "12")
                        .param("unit", "kg")
                        .param("price", "27.5")
                        .param("category", "Vegetables")
                        .param("description", "Harvested today")
                        .param("cropId", String.valueOf(crop.getId()))
                        .param("suggestionId", suggestionId)
                        .header("Authorization", "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cropId").value(crop.getId()));

        List<PriceSuggestionLog> logs = logRepository.findAll();
        PriceSuggestionLog linked = logs.stream()
                .filter(entry -> entry.getId().equals(Long.valueOf(suggestionId)))
                .findFirst()
                .orElseThrow();
        assertNotNull(linked.getListingId());
        assertEquals(0, new BigDecimal("27.50").compareTo(linked.getFarmerPricePerKg()));
    }
}
