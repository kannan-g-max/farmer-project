package com.farmeragri.repository;

import com.farmeragri.entity.MandiMarket;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface MandiMarketRepository extends JpaRepository<MandiMarket, Long> {

    boolean existsByStateIgnoreCaseAndDistrictIgnoreCaseAndMarketNameIgnoreCase(
            String state, String district, String marketName);

    Optional<MandiMarket> findByStateIgnoreCaseAndDistrictIgnoreCaseAndMarketNameIgnoreCase(
            String state, String district, String marketName);

        @Query("select distinct m.district from MandiMarket m where lower(m.state) = lower(:state) order by m.district")
        List<String> findDistinctDistrictsByState(@Param("state") String state);
}