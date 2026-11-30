package com.farmeragri.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "mandi_market", uniqueConstraints = @UniqueConstraint(
        name = "uk_mandi_market_location", columnNames = {"state", "district", "market_name"}))
public class MandiMarket {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String state;

    @Column(nullable = false, length = 120)
    private String district;

    @Column(name = "market_name", nullable = false, length = 160)
    private String marketName;
}