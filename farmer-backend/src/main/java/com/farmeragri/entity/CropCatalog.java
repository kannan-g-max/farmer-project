package com.farmeragri.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "crop_catalog")
public class CropCatalog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 80)
    private String name;

    @Column(name = "tamil_name", length = 120)
    private String tamilName;

    @Column(name = "category_id")
    private Long categoryId;

    @Column(name = "category_name", length = 80)
    private String categoryName;

    @Column(name = "agmarknet_commodity", length = 160)
    private String agmarknetCommodity = "UNMAPPED";

    @Column(name = "commodity_aliases", length = 500)
    private String commodityAliases;

    @Column(name = "default_unit", length = 20)
    private String defaultUnit = "kg";

    @Column(name = "shelf_life_hours", nullable = false)
    private Integer shelfLifeHours;

    @Column(name = "min_price_per_kg", nullable = false, precision = 12, scale = 2)
    private BigDecimal minPricePerKg;

    @Column(nullable = false)
    private Boolean active = true;
}