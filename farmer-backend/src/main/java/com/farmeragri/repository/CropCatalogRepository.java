package com.farmeragri.repository;

import com.farmeragri.entity.CropCatalog;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CropCatalogRepository extends JpaRepository<CropCatalog, Long> {
}