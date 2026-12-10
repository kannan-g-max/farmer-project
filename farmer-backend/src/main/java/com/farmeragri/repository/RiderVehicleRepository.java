package com.farmeragri.repository;

import com.farmeragri.entity.RiderVehicle;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface RiderVehicleRepository extends JpaRepository<RiderVehicle, Long> {
    Optional<RiderVehicle> findByRiderId(Long riderId);
    boolean existsByRegistrationNumberIgnoreCase(String registrationNumber);
}