package com.farmeragri.controller;

import com.farmeragri.entity.CropCatalog;
import com.farmeragri.entity.FarmerUser;
import com.farmeragri.entity.MandiPriceDaily;
import com.farmeragri.entity.ProductCategory;
import com.farmeragri.repository.CropCatalogRepository;
import com.farmeragri.repository.FarmerUserRepository;
import com.farmeragri.repository.MandiPriceDailyRepository;
import com.farmeragri.repository.ProductCategoryRepository;
import com.farmeragri.security.JwtService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

import static org.hamcrest.Matchers.hasItem;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(classes = com.example.farmer_backend.FarmerBackendApplication.class)
@AutoConfigureMockMvc
@Transactional
class CatalogAndBenchmarkIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ProductCategoryRepository categoryRepository;

    @Autowired
    private CropCatalogRepository cropRepository;

    @Autowired
    private MandiPriceDailyRepository mandiPriceRepository;

    @Autowired
    private FarmerUserRepository farmerRepository;

    @Autowired
    private JwtService jwtService;

    @Test
    void seededCategoriesAndCropsIncludeAllMajorGroupsAndTamilNames() throws Exception {
        List<ProductCategory> categories = categoryRepository.findByActiveTrueOrderByNameAsc();
        assertTrue(categories.size() >= 8);
        assertTrue(cropRepository.findByActiveTrueOrderByNameAsc().size() >= 47);

        mockMvc.perform(get("/api/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].name", hasItem("Cereals")))
                .andExpect(jsonPath("$[*].name", hasItem("Pulses")))
                .andExpect(jsonPath("$[*].name", hasItem("Oilseeds")))
                .andExpect(jsonPath("$[*].name", hasItem("Spices")))
                .andExpect(jsonPath("$[*].name", hasItem("Plantation Crops")));

        mockMvc.perform(get("/api/crops"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].name", hasItem("Turmeric")))
                .andExpect(jsonPath("$[*].tamilName", hasItem("தக்காளி")));
    }

    @Test
    void flexibleBenchmarkMatchesAgmarknetAliasesAndDistrictVariants() throws Exception {
        CropCatalog bhindi = cropRepository.findByNameIgnoreCase("Bhindi").orElseThrow();
        CropCatalog rice = cropRepository.findByNameIgnoreCase("Rice").orElseThrow();
        assertTrue(Boolean.TRUE.equals(bhindi.getActive()));
        assertEquals("Bhindi(Ladies Finger)", bhindi.getAgmarknetCommodity());

        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        MandiPriceDaily bhindiPrice = new MandiPriceDaily();
        bhindiPrice.setState("Tamil Nadu");
        bhindiPrice.setDistrict("Tiruchirapalli");
        bhindiPrice.setMarket("Trichy Gandhi Market");
        bhindiPrice.setCommodity("Bhindi(Ladies Finger)");
        bhindiPrice.setVariety("Local");
        bhindiPrice.setGrade("FAQ");
        bhindiPrice.setArrivalDate(today);
        bhindiPrice.setMinPriceQuintal(new BigDecimal("2000.00"));
        bhindiPrice.setMaxPriceQuintal(new BigDecimal("4000.00"));
        bhindiPrice.setModalPriceQuintal(new BigDecimal("3000.00"));
        bhindiPrice.setPulledAt(LocalDateTime.now());
        mandiPriceRepository.save(bhindiPrice);

        MandiPriceDaily ricePrice = new MandiPriceDaily();
        ricePrice.setState("Tamil Nadu");
        ricePrice.setDistrict("Thanjavur");
        ricePrice.setMarket("Thanjavur APMC");
        ricePrice.setCommodity("Paddy(Dhan)(Common)");
        ricePrice.setVariety("ADT 43");
        ricePrice.setGrade("FAQ");
        ricePrice.setArrivalDate(today.minusDays(10));
        ricePrice.setMinPriceQuintal(new BigDecimal("2200.00"));
        ricePrice.setMaxPriceQuintal(new BigDecimal("2800.00"));
        ricePrice.setModalPriceQuintal(new BigDecimal("2500.00"));
        ricePrice.setPulledAt(LocalDateTime.now());
        mandiPriceRepository.save(ricePrice);

        FarmerUser farmer = farmerRepository.findByFarmerId("FARM001").orElseThrow();
        String farmerToken = jwtService.generateToken(farmer.getFarmerId(), farmer.getId(), "FARMER");

        mockMvc.perform(get("/api/price/suggestion")
                        .param("cropId", String.valueOf(bhindi.getId()))
                        .param("district", "Trichy, TN")
                        .param("quantityKg", "10")
                        .header("Authorization", "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.noData").value(false))
                .andExpect(jsonPath("$.modalPerKg").value(30.0))
                .andExpect(jsonPath("$.market").value("Trichy Gandhi Market"));

        mockMvc.perform(get("/api/price/suggestion")
                        .param("cropId", String.valueOf(rice.getId()))
                        .param("district", "Thanjavur")
                        .param("quantityKg", "50")
                        .header("Authorization", "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.noData").value(false))
                .andExpect(jsonPath("$.modalPerKg").value(25.0))
                .andExpect(jsonPath("$.benchmarkLevel").value("DISTRICT_LATEST_DATE"));
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void adminCanManageCategoriesAndCropsWithDuplicateProtectionAndFarmerCanPostExpandedCategory() throws Exception {
        mockMvc.perform(post("/api/admin/categories")
                        .with(user("farmer").roles("FARMER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Medicinal\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/admin/categories")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Medicinal Herbs\",\"tamilName\":\"மூலிகைகள்\",\"description\":\"Herbal crops\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Medicinal Herbs"));

        mockMvc.perform(post("/api/admin/categories")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"medicinal herbs\"}"))
                .andExpect(status().isConflict());

        ProductCategory herbs = categoryRepository.findByNameIgnoreCase("Medicinal Herbs").orElseThrow();

        mockMvc.perform(post("/api/admin/crops")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name":"Tulsi",
                                  "tamilName":"துளசி",
                                  "categoryId":%d,
                                  "agmarknetCommodity":"Tulsi",
                                  "minPricePerKg":45.00,
                                  "shelfLifeHours":48
                                }
                                """.formatted(herbs.getId())))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Tulsi"))
                .andExpect(jsonPath("$.categoryName").value("Medicinal Herbs"));

        mockMvc.perform(post("/api/admin/crops")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name":"tulsi",
                                  "minPricePerKg":40.00,
                                  "shelfLifeHours":48
                                }
                                """))
                .andExpect(status().isConflict());

        CropCatalog tulsi = cropRepository.findByNameIgnoreCase("Tulsi").orElseThrow();

        mockMvc.perform(put("/api/admin/crops/{id}/status", tulsi.getId()).param("active", "false"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));

        FarmerUser farmer = farmerRepository.findByFarmerId("FARM001").orElseThrow();
        String farmerToken = jwtService.generateToken(farmer.getFarmerId(), farmer.getId(), "FARMER");
        CropCatalog turmeric = cropRepository.findByNameIgnoreCase("Turmeric").orElseThrow();

        MockMultipartFile file = new MockMultipartFile("file", "turmeric.jpg", "image/jpeg", "img".getBytes());
        mockMvc.perform(multipart("/api/products/upload")
                        .file(file)
                        .param("name", "Erode Turmeric")
                        .param("quantity", "20")
                        .param("unit", "kg")
                        .param("price", "95")
                        .param("category", "Spices")
                        .param("description", "Sun-dried turmeric fingers")
                        .param("cropId", String.valueOf(turmeric.getId()))
                        .header("Authorization", "Bearer " + farmerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.category").value("Spices"))
                .andExpect(jsonPath("$.cropId").value(turmeric.getId()));
    }
}
