package com.farmeragri.repository;

import com.farmeragri.entity.MarketPriceSyncConfig;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MarketPriceSyncConfigRepository extends JpaRepository<MarketPriceSyncConfig, Long> {
}
