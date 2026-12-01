package com.farmeragri.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.farmeragri.config.DataGovProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;

@Slf4j
@Service
public class DataGovApiClient {

    private final DataGovProperties properties;
    private final RestClient restClient;

    public DataGovApiClient(DataGovProperties properties) {
        this.properties = properties;
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(10_000);
        requestFactory.setReadTimeout(20_000);
        this.restClient = RestClient.builder()
                .baseUrl("https://api.data.gov.in")
                .requestFactory(requestFactory)
                .build();
    }

    public JsonNode fetchPage(int offset, int limit) {
        return fetchPage(offset, limit, properties.getState());
    }

    public JsonNode fetchPage(int offset, int limit, String stateFilter) {
        if (!StringUtils.hasText(properties.getApiKey())) {
            throw new IllegalStateException("DATA_GOV_API_KEY is not configured");
        }
        boolean useStateFilter = StringUtils.hasText(stateFilter)
                && !"ALL".equalsIgnoreCase(stateFilter.trim());

        JsonNode response = fetchWithRetry(offset, limit, useStateFilter ? "filters[state.keyword]" : null, stateFilter);
        if (useStateFilter && offset == 0 && response.path("records").isEmpty()) {
            log.info("No Agmarknet records matched filters[state.keyword]={}; retrying with filters[state]", stateFilter);
            JsonNode fallback = fetchWithRetry(offset, limit, "filters[state]", stateFilter);
            if (!fallback.path("records").isEmpty()) {
                return fallback;
            }
        }
        return response;
    }

    private JsonNode fetchWithRetry(int offset, int limit, String filterKey, String filterValue) {
        String failureType = "Unknown";
        for (int attempt = 1; attempt <= 2; attempt++) {
            try {
                JsonNode response = restClient.get()
                        .uri(uriBuilder -> {
                            var builder = uriBuilder
                                    .path("/resource/{resourceId}")
                                    .queryParam("api-key", properties.getApiKey())
                                    .queryParam("format", "json")
                                    .queryParam("limit", limit)
                                    .queryParam("offset", offset);
                            if (filterKey != null && StringUtils.hasText(filterValue)) {
                                builder.queryParam(filterKey, filterValue.trim());
                            }
                            return builder.build(properties.getResourceId());
                        })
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
                log.warn("data.gov.in request failed; retrying once after a short delay ({})", failureType);
                try {
                    Thread.sleep(1000);
                } catch (InterruptedException interruptedException) {
                    Thread.currentThread().interrupt();
                    throw new IllegalStateException("Interrupted while retrying data.gov.in request", interruptedException);
                }
            }
        }
        log.error("data.gov.in request failed after one retry ({})", failureType);
        throw new IllegalStateException("data.gov.in request failed (" + failureType + ")");
    }
}
