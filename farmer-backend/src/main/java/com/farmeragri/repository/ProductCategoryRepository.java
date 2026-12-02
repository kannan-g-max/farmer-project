package com.farmeragri.repository;

import com.farmeragri.entity.ProductCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProductCategoryRepository extends JpaRepository<ProductCategory, Long> {
    List<ProductCategory> findByActiveTrueOrderByNameAsc();
    List<ProductCategory> findAllByOrderByNameAsc();
    Optional<ProductCategory> findByNameIgnoreCase(String name);
    Optional<ProductCategory> findByTamilNameIgnoreCase(String tamilName);
    boolean existsByNameIgnoreCase(String name);
    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);
}
