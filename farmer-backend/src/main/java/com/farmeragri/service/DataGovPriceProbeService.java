package com.farmeragri.service;

import com.fasterxml.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class DataGovPriceProbeService {

    private final DataGovApiClient dataGovApiClient;

    public JsonNode probe() {
        return dataGovApiClient.fetchPage(0, 3);
    }
}