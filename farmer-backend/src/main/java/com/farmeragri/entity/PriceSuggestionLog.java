package com.farmeragri.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "price_suggestion_log")
public class PriceSuggestionLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "farmer_id", nullable = false)
    private Long farmerId;

    @Column(name = "listing_id")
    private Long listingId;

    @Column(name = "crop_id", nullable = false)
    private Long cropId;

    @Column(nullable = false, length = 120)
    private String district;

    @Column(length = 100)
    private String state;

    @Column(length = 160)
    private String market;

    @Column(name = "benchmark_per_kg", precision = 12, scale = 4)
    private BigDecimal benchmarkPerKg;

    @Column(name = "suggested_per_kg", precision = 12, scale = 4)
    private BigDecimal suggestedPerKg;

    @Column(name = "farmer_price_per_kg", precision = 12, scale = 4)
    private BigDecimal farmerPricePerKg;

    @Column(name = "as_of_date")
    private LocalDate asOfDate;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}