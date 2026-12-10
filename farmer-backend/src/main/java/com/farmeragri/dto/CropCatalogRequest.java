package com.farmeragri.dto;

import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
public class CropCatalogRequest {
    private String name;
    private String tamilName;
    private Long categoryId;
    private String categoryName;
    private String agmarknetCommodity;
    private String commodityAliases;
    private String defaultUnit;
    private Integer shelfLifeHours;
    private BigDecimal minPricePerKg;
    private Boolean active;
}
