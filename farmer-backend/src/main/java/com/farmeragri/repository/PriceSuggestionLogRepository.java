package com.farmeragri.repository;

import com.farmeragri.entity.PriceSuggestionLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.Optional;

public interface PriceSuggestionLogRepository extends JpaRepository<PriceSuggestionLog, Long> {
    Optional<PriceSuggestionLog> findByIdAndFarmerIdAndListingIdIsNull(Long id, Long farmerId);

    Optional<PriceSuggestionLog> findTopByFarmerIdAndCropIdAndDistrictIgnoreCaseAndListingIdIsNullAndCreatedAtAfterOrderByCreatedAtDesc(
            Long farmerId, Long cropId, String district, LocalDateTime createdAfter);
}