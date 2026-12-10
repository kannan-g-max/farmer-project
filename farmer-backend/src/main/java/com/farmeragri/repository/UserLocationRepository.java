package com.farmeragri.repository;

import com.farmeragri.entity.UserLocation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserLocationRepository extends JpaRepository<UserLocation, Long> {
    Optional<UserLocation> findByUserRoleAndUserId(String userRole, Long userId);
}