package com.farmeragri.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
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
@Table(name = "mandi_price_daily", uniqueConstraints = @UniqueConstraint(
        name = "uk_mandi_price_daily_location_crop_date",
        columnNames = {"state", "district", "market", "commodity", "variety", "grade", "arrival_date"}))
public class MandiPriceDaily {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String state;

    @Column(nullable = false, length = 120)
    private String district;

    @Column(nullable = false, length = 160)
    private String market;

    @Column(nullable = false, length = 160)
    private String commodity;

    @Column(nullable = false, length = 120)
    private String variety = "";

    @Column(nullable = false, length = 80)
    private String grade = "";

    @Column(name = "arrival_date", nullable = false)
    private LocalDate arrivalDate;

    @Column(name = "min_price_quintal", nullable = false, precision = 14, scale = 2)
    private BigDecimal minPriceQuintal;

    @Column(name = "max_price_quintal", nullable = false, precision = 14, scale = 2)
    private BigDecimal maxPriceQuintal;

    @Column(name = "modal_price_quintal", nullable = false, precision = 14, scale = 2)
    private BigDecimal modalPriceQuintal;

    @Column(name = "pulled_at", nullable = false)
    private LocalDateTime pulledAt;

    @PrePersist
    public void prePersist() {
        if (pulledAt == null) {
            pulledAt = LocalDateTime.now();
        }
    }
}