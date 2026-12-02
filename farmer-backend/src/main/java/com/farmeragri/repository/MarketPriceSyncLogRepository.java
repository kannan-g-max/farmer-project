package com.farmeragri.repository;

import com.farmeragri.entity.MarketPriceSyncLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MarketPriceSyncLogRepository extends JpaRepository<MarketPriceSyncLog, Long> {
    List<MarketPriceSyncLog> findTop20ByOrderByStartedAtDescIdDesc();
    Optional<MarketPriceSyncLog> findTop1ByOrderByStartedAtDescIdDesc();
}
