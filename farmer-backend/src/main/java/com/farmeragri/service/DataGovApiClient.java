package com.farmeragri.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.farmeragri.config.DataGovProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Slf4j
@Service
@RequiredArgsConstructor
public class DataGovApiClient {

    private final DataGovProperties properties;
    private final RestClient restClient = RestClient.create("https://api.data.gov.in");

    public JsonNode fetchPage(int offset, int limit) {
        if (properties.getApiKey() == null || properties.getApiKey().isBlank()) {
            throw new IllegalStateException("DATA_GOV_API_KEY is not configured");
        }

        String failureType = "Unknown";
        for (int attempt = 1; attempt <= 2; attempt++) {
            try {
                JsonNode response = restClient.get()
                        .uri(uriBuilder -> uriBuilder
                                .path("/resource/{resourceId}")
                                .queryParam("api-key", properties.getApiKey())
                                .queryParam("format", "json")
                                .queryParam("limit", limit)
                                .queryParam("offset", offset)
                                .queryParam("filters[state.keyword]", properties.getState())
                                .build(properties.getResourceId()))
                        .retrieve()
                        .body(JsonNode.class);
                if (response == null || !response.path("records").isArray()) {
                    throw new IllegalStateException("data.gov.in response does not contain a records array");
                }
                return response;
            } catch (RuntimeException exception) {
                failureType = exception.getClass().getSimpleName();
                if (attempt == 2) {
                    break;
                }
                log.warn("data.gov.in request failed; retrying once after a short delay ({})",
                        exception.getClass().getSimpleName());
                try {
                    Thread.sleep(1000);
                } catch (InterruptedException interruptedException) {
                    Thread.currentThread().interrupt();
                    throw new IllegalStateException("Interrupted while retrying data.gov.in request", interruptedException);
                }
            }
        }
        log.error("data.gov.in request failed after one retry ({})", failureType);
        throw new IllegalStateException("data.gov.in request failed after one retry");
    }
}