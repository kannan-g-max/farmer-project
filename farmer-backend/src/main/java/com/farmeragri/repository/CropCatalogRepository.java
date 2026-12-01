package com.farmeragri.repository;

import com.farmeragri.entity.CropCatalog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CropCatalogRepository extends JpaRepository<CropCatalog, Long> {
    List<CropCatalog> findByActiveTrueOrderByNameAsc();
    List<CropCatalog> findByActiveTrueAndCategoryIdOrderByNameAsc(Long categoryId);
    List<CropCatalog> findAllByOrderByNameAsc();
    Optional<CropCatalog> findByNameIgnoreCase(String name);
    Optional<CropCatalog> findByTamilNameIgnoreCase(String tamilName);
    Optional<CropCatalog> findByAgmarknetCommodityIgnoreCase(String agmarknetCommodity);
    boolean existsByNameIgnoreCase(String name);
    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);
}
