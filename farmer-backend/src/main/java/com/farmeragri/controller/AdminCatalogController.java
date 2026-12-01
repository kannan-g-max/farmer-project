package com.farmeragri.controller;

import com.farmeragri.dto.CategoryRequest;
import com.farmeragri.dto.CropCatalogRequest;
import com.farmeragri.entity.CropCatalog;
import com.farmeragri.entity.ProductCategory;
import com.farmeragri.service.CatalogService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class AdminCatalogController {

    private final CatalogService catalogService;

    @GetMapping("/api/categories")
    public ResponseEntity<List<ProductCategory>> activeCategories() {
        return ResponseEntity.ok(catalogService.listActiveCategories());
    }

    @GetMapping("/api/admin/categories")
    public ResponseEntity<List<ProductCategory>> allCategories() {
        return ResponseEntity.ok(catalogService.listAllCategories());
    }

    @PostMapping("/api/admin/categories")
    public ResponseEntity<ProductCategory> createCategory(@RequestBody CategoryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(catalogService.createCategory(request));
    }

    @PutMapping("/api/admin/categories/{id}")
    public ResponseEntity<ProductCategory> updateCategory(@PathVariable Long id,
                                                          @RequestBody CategoryRequest request) {
        return ResponseEntity.ok(catalogService.updateCategory(id, request));
    }

    @PutMapping("/api/admin/categories/{id}/status")
    public ResponseEntity<ProductCategory> setCategoryStatus(@PathVariable Long id,
                                                             @RequestParam boolean active) {
        return ResponseEntity.ok(catalogService.setCategoryStatus(id, active));
    }

    @GetMapping("/api/admin/crops")
    public ResponseEntity<List<CropCatalog>> allCrops() {
        return ResponseEntity.ok(catalogService.listAllCrops());
    }

    @PostMapping("/api/admin/crops")
    public ResponseEntity<CropCatalog> createCrop(@RequestBody CropCatalogRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(catalogService.createCrop(request));
    }

    @PutMapping("/api/admin/crops/{id}")
    public ResponseEntity<CropCatalog> updateCrop(@PathVariable Long id,
                                                  @RequestBody CropCatalogRequest request) {
        return ResponseEntity.ok(catalogService.updateCrop(id, request));
    }

    @PutMapping("/api/admin/crops/{id}/status")
    public ResponseEntity<CropCatalog> setCropStatus(@PathVariable Long id,
                                                     @RequestParam boolean active) {
        return ResponseEntity.ok(catalogService.setCropStatus(id, active));
    }
}
