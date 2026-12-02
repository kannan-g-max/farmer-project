package com.farmeragri.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.farmeragri.service.DataGovPriceProbeService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.doThrow;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(classes = com.example.farmer_backend.FarmerBackendApplication.class)
@AutoConfigureMockMvc
class AdminPriceProbeSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private DataGovPriceProbeService probeService;

    @Test
    void probeRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/admin/price/probe"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void probeRequiresAdminRole() throws Exception {
        mockMvc.perform(get("/api/admin/price/probe").with(user("farmer").roles("FARMER")))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void adminReceivesRawProbeJson() throws Exception {
        var response = objectMapper.readTree("{\"records\":[{\"arrival_date\":\"2026-11-28\"}]}");
        when(probeService.probe()).thenReturn(response);

        mockMvc.perform(get("/api/admin/price/probe"))
                .andExpect(status().isOk())
                .andExpect(content().json("{\"records\":[{\"arrival_date\":\"2026-11-28\"}]}"));

        verify(probeService).probe();
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void upstreamProbeFailureReturnsBadGateway() throws Exception {
        doThrow(new IllegalStateException("upstream unavailable")).when(probeService).probe();

        mockMvc.perform(get("/api/admin/price/probe"))
                .andExpect(status().isBadGateway())
                .andExpect(content().json("{\"message\":\"data.gov.in probe failed\"}"));
    }

    @Test
    void missingPublicImageReturnsNotFound() throws Exception {
        mockMvc.perform(get("/uploads/definitely-missing-product-image.jpg"))
                .andExpect(status().isNotFound());
    }
}