package com.farmeragri.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "datagov")
public class DataGovProperties {

    private String apiKey = "";
    private String resourceId = "9ef84268-d588-465a-a308-a864a43d0070";
    private String state = "Tamil Nadu";
    private int pageSize = 500;
    private int maxPages = 25;
}