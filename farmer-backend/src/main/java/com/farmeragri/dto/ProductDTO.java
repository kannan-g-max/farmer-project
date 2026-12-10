package com.farmeragri.dto;

import com.farmeragri.entity.FarmerUser;
import com.farmeragri.entity.Product;
import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;
import java.util.Locale;

@Getter
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ProductDTO {
    private Long id;
    private String name;
    private Long cropId;
    private Double price;
    private Double quantity;
    private String unit;
    private String category;
    private String description;
    private String imageUrl;
    private String farmerName;
    private String farmerDistrict;
    private String farmerHandle;
    private String distance;
    private Boolean inStock;
    private LocalDateTime createdAt;

    public static ProductDTO from(Product product, FarmerUser farmer, String distance) {
        return from(product, farmer, distance, product.getImageUrl());
    }

    public static ProductDTO from(Product product, FarmerUser farmer, String distance, String imageUrl) {
        String farmerHandle = null;
        if (farmer != null && farmer.getFarmerId() != null) {
            farmerHandle = "@" + farmer.getFarmerId().toLowerCase(Locale.ROOT);
        }

        String farmerDistrict = null;
        if (farmer != null) {
            if (farmer.getDistrict() != null && !farmer.getDistrict().isBlank()) {
                farmerDistrict = farmer.getDistrict();
            } else if (farmer.getLocation() != null && !farmer.getLocation().isBlank()) {
                farmerDistrict = farmer.getLocation().split(",", 2)[0].trim();
            }
        }

        return ProductDTO.builder()
                .id(product.getId())
                .name(product.getName())
                .cropId(product.getCropId())
                .price(product.getPrice())
                .quantity(product.getQuantity())
                .unit(product.getUnit())
                .category(product.getCategory())
                .description(product.getDescription())
                .imageUrl(imageUrl)
                .farmerName(farmer == null ? null : farmer.getName())
                .farmerDistrict(farmerDistrict)
                .farmerHandle(farmerHandle)
                .distance(distance)
                .inStock(product.getInStock())
                .createdAt(product.getCreatedAt())
                .build();
    }
}
