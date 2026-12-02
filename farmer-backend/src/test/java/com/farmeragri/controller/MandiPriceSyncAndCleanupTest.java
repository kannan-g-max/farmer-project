package com.farmeragri.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.farmeragri.config.DataGovProperties;
import com.farmeragri.entity.MandiPriceDaily;
import com.farmeragri.entity.MarketPriceSyncConfig;
import com.farmeragri.repository.MandiPriceDailyRepository;
import com.farmeragri.repository.MarketPriceSyncConfigRepository;
import com.farmeragri.repository.MarketPriceSyncLogRepository;
import com.farmeragri.repository.ProductRepository;
import com.farmeragri.service.DataGovApiClient;
import com.farmeragri.service.MandiPriceRefreshService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(classes = com.example.farmer_backend.FarmerBackendApplication.class)
@AutoConfigureMockMvc
class MandiPriceSyncAndCleanupTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private MandiPriceDailyRepository priceRepository;

    @Autowired
    private MarketPriceSyncConfigRepository syncConfigRepository;

    @Autowired
    private MarketPriceSyncLogRepository syncLogRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private MandiPriceRefreshService refreshService;
    
        @Autowired
        private DataGovProperties dataGovProperties;

    @MockBean
    private DataGovApiClient apiClient;

    @BeforeEach
    void setUp() {
        priceRepository.deleteAll();
        syncLogRepository.deleteAll();
        syncConfigRepository.deleteAll();
        dataGovProperties.setPageSize(500);
        dataGovProperties.setMaxPages(25);
    }

    @Test
    @WithMockUser(username = "ADMIN001", roles = "ADMIN")
    void manualRefreshReplacesOutdatedRowsAndPreservesListings() throws Exception {
        long existingListingsBefore = productRepository.count();

        MandiPriceDaily outdated = new MandiPriceDaily();
        outdated.setState("Tamil Nadu");
        outdated.setDistrict("Salem");
        outdated.setMarket("Old Market");
        outdated.setCommodity("Tomato");
        outdated.setVariety("Local");
        outdated.setGrade("FAQ");
        outdated.setArrivalDate(LocalDate.now(ZoneId.of("Asia/Kolkata")).minusDays(5));
        outdated.setMinPriceQuintal(new BigDecimal("1000.00"));
        outdated.setMaxPriceQuintal(new BigDecimal("2000.00"));
        outdated.setModalPriceQuintal(new BigDecimal("1500.00"));
        outdated.setPulledAt(LocalDateTime.now());
        priceRepository.save(outdated);

        String todayStr = LocalDate.now(ZoneId.of("Asia/Kolkata")).toString();
        var apiPayload = objectMapper.readTree("""
                {
                  "records": [
                    {"state":"Tamil Nadu","district":"Madurai","market":"Madurai APMC","commodity":"Tomato","variety":"Hybrid","grade":"FAQ","arrival_date":"%s","min_price":"1800","max_price":"3200","modal_price":"2600"},
                    {"state":"Tamil Nadu","district":"Madurai","market":"Madurai APMC","commodity":"Tomato","variety":"Hybrid","grade":"FAQ","arrival_date":"%s","min_price":"1900","max_price":"3300","modal_price":"2700"},
                    {"state":"Tamil Nadu","district":"Coimbatore","market":"Pollachi","commodity":"Coconut","variety":"","grade":"","arrival_date":"%s","min_price":"2500","max_price":"3800","modal_price":"3100"}
                  ]
                }
                """.formatted(todayStr, todayStr, todayStr));
        when(apiClient.fetchPage(anyInt(), anyInt())).thenReturn(apiPayload);

        mockMvc.perform(post("/api/admin/price/refresh"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"))
                .andExpect(jsonPath("$.fetched").value(3))
                .andExpect(jsonPath("$.inserted").value(2))
                .andExpect(jsonPath("$.deleted").value(1));

        assertEquals(2, priceRepository.count());
        assertEquals(existingListingsBefore, productRepository.count());
        assertTrue(priceRepository.findAll().stream().noneMatch(row -> "Old Market".equals(row.getMarket())));

        mockMvc.perform(get("/api/admin/price/status"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Success"))
                .andExpect(jsonPath("$.activeRecordCount").value(2))
                .andExpect(jsonPath("$.lastDeleted").value(1))
                .andExpect(jsonPath("$.logs[0].status").value("Success"));
    }

    @Test
    @WithMockUser(username = "ADMIN001", roles = "ADMIN")
    void apiFailureOrEmptyResponsePreservesExistingValidMarketData() throws Exception {
        MandiPriceDaily validExisting = new MandiPriceDaily();
        validExisting.setState("Tamil Nadu");
        validExisting.setDistrict("Madurai");
        validExisting.setMarket("Madurai APMC");
        validExisting.setCommodity("Onion");
        validExisting.setVariety("Bellary");
        validExisting.setGrade("FAQ");
        validExisting.setArrivalDate(LocalDate.now(ZoneId.of("Asia/Kolkata")));
        validExisting.setMinPriceQuintal(new BigDecimal("2000.00"));
        validExisting.setMaxPriceQuintal(new BigDecimal("3500.00"));
        validExisting.setModalPriceQuintal(new BigDecimal("2800.00"));
        validExisting.setPulledAt(LocalDateTime.now());
        priceRepository.save(validExisting);

        when(apiClient.fetchPage(anyInt(), anyInt())).thenReturn(objectMapper.readTree("{\"records\":[]}"));

        mockMvc.perform(post("/api/admin/price/refresh"))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.status").value("FAILED"));

        assertEquals(1, priceRepository.count());

        when(apiClient.fetchPage(anyInt(), anyInt())).thenThrow(new IllegalStateException("Upstream timeout"));

        mockMvc.perform(post("/api/admin/price/refresh"))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.status").value("FAILED"));

        assertEquals(1, priceRepository.count());

        mockMvc.perform(get("/api/admin/price/status"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Failed"))
                .andExpect(jsonPath("$.activeRecordCount").value(1));
    }
    
    @Test
    @WithMockUser(username = "ADMIN001", roles = "ADMIN")
    void incompletePageLimitPreservesExistingSnapshot() throws Exception {
        priceRepository.save(price("Tamil Nadu", "Old Madurai Market", "Tomato"));
        dataGovProperties.setPageSize(1);
        dataGovProperties.setMaxPages(1);
        String today = LocalDate.now(ZoneId.of("Asia/Kolkata")).toString();
        when(apiClient.fetchPage(anyInt(), anyInt())).thenReturn(objectMapper.readTree("""
                {"records":[{"state":"Tamil Nadu","district":"Madurai","market":"Madurai APMC",
                 "commodity":"Tomato","variety":"Hybrid","grade":"FAQ","arrival_date":"%s",
                 "min_price":"1000","max_price":"2000","modal_price":"1500"}]}
                """.formatted(today)));

        mockMvc.perform(post("/api/admin/price/refresh"))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.status").value("FAILED"));

        assertEquals(1, priceRepository.count());
        assertTrue(priceRepository.findAll().stream().anyMatch(row -> "Old Madurai Market".equals(row.getMarket())));
    }

    @Test
    @WithMockUser(username = "ADMIN001", roles = "ADMIN")
    void partialParseKeepsOldRowsAndRefreshDoesNotDeleteOtherStates() throws Exception {
        priceRepository.save(price("Tamil Nadu", "Old Madurai Market", "Tomato"));
        priceRepository.save(price("Karnataka", "Bengaluru Market", "Tomato"));
        String today = LocalDate.now(ZoneId.of("Asia/Kolkata")).toString();
        when(apiClient.fetchPage(anyInt(), anyInt())).thenReturn(objectMapper.readTree("""
                {"records":[
                  {"state":"Tamil Nadu","district":"Madurai","market":"Madurai New APMC",
                   "commodity":"Tomato","variety":"Hybrid","grade":"FAQ","arrival_date":"%s",
                   "min_price":"1000","max_price":"2000","modal_price":"1500"},
                  {"state":"Tamil Nadu","district":"Madurai","market":"Broken APMC",
                   "commodity":"Tomato","variety":"Hybrid","grade":"FAQ","arrival_date":"%s",
                   "min_price":"N/A","max_price":"2000","modal_price":"1500"}
                ]}
                """.formatted(today, today)));

        mockMvc.perform(post("/api/admin/price/refresh"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fetched").value(2))
                .andExpect(jsonPath("$.inserted").value(1))
                .andExpect(jsonPath("$.skipped").value(1))
                .andExpect(jsonPath("$.deleted").value(0));

        assertEquals(3, priceRepository.count());
        assertTrue(priceRepository.findAll().stream().anyMatch(row -> "Old Madurai Market".equals(row.getMarket())));
        assertTrue(priceRepository.findAll().stream().anyMatch(row -> "Bengaluru Market".equals(row.getMarket())));
    }

    private MandiPriceDaily price(String state, String market, String commodity) {
        MandiPriceDaily price = new MandiPriceDaily();
        price.setState(state);
        price.setDistrict(state.equals("Tamil Nadu") ? "Madurai" : "Bengaluru");
        price.setMarket(market);
        price.setCommodity(commodity);
        price.setVariety("Local");
        price.setGrade("FAQ");
        price.setArrivalDate(LocalDate.now(ZoneId.of("Asia/Kolkata")).minusDays(1));
        price.setMinPriceQuintal(new BigDecimal("1000.00"));
        price.setMaxPriceQuintal(new BigDecimal("2000.00"));
        price.setModalPriceQuintal(new BigDecimal("1500.00"));
        price.setPulledAt(LocalDateTime.now());
        return price;
    }

    @Test
    void adminScheduleConfigAndScheduledRunFollowAdminChoice() throws Exception {
        mockMvc.perform(get("/api/admin/price/status"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(put("/api/admin/price/schedule")
                        .with(user("farmer").roles("FARMER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshMode\":\"MANUAL\",\"dailyTime\":\"07:30\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/admin/price/schedule")
                        .with(user("ADMIN001").roles("ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshMode\":\"MANUAL\",\"dailyTime\":\"07:30\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.refreshMode").value("MANUAL"))
                .andExpect(jsonPath("$.nextScheduledAt").doesNotExist());

        // Manual mode should not run automatically when scheduler ticks
        refreshService.runScheduledIfDue();
        assertEquals(0, syncLogRepository.count());

        // Daily mode due in the past should execute automatically
        MarketPriceSyncConfig config = refreshService.getOrCreateConfig();
        config.setRefreshMode(MarketPriceSyncConfig.MODE_DAILY);
        config.setDailyTime("06:00");
        config.setNextScheduledAt(LocalDateTime.now(ZoneId.of("Asia/Kolkata")).minusMinutes(1));
        syncConfigRepository.save(config);

        String todayStr = LocalDate.now(ZoneId.of("Asia/Kolkata")).toString();
        when(apiClient.fetchPage(anyInt(), anyInt())).thenReturn(objectMapper.readTree("""
                {"records":[{"state":"Tamil Nadu","district":"Erode","market":"Erode APMC","commodity":"Turmeric","variety":"Finger","grade":"FAQ","arrival_date":"%s","min_price":"8000","max_price":"11000","modal_price":"9500"}]}
                """.formatted(todayStr)));

        refreshService.runScheduledIfDue();

        assertEquals(1, priceRepository.count());
        assertEquals("SUCCESS", syncLogRepository.findTop1ByOrderByStartedAtDescIdDesc().orElseThrow().getStatus());
        assertEquals("SCHEDULED", syncLogRepository.findTop1ByOrderByStartedAtDescIdDesc().orElseThrow().getTriggerType());

        mockMvc.perform(put("/api/admin/price/schedule")
                        .with(user("ADMIN001").roles("ADMIN"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshMode\":\"MANUAL\"}"))
                .andExpect(status().isOk());
        assertNull(syncConfigRepository.findById(1L).orElseThrow().getNextScheduledAt());
    }
}
