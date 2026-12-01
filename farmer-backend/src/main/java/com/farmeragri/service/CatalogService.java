package com.farmeragri.service;

import com.farmeragri.dto.CategoryRequest;
import com.farmeragri.dto.CropCatalogRequest;
import com.farmeragri.entity.CropCatalog;
import com.farmeragri.entity.Product;
import com.farmeragri.entity.ProductCategory;
import com.farmeragri.exception.ApiException;
import com.farmeragri.repository.CropCatalogRepository;
import com.farmeragri.repository.ProductCategoryRepository;
import com.farmeragri.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CatalogService {

    private final ProductCategoryRepository categoryRepository;
    private final CropCatalogRepository cropRepository;
    private final ProductRepository productRepository;

    public List<ProductCategory> listActiveCategories() {
        return categoryRepository.findByActiveTrueOrderByNameAsc();
    }

    public List<ProductCategory> listAllCategories() {
        return categoryRepository.findAllByOrderByNameAsc();
    }

    public List<CropCatalog> listActiveCrops(Long categoryId) {
        Set<Long> activeCategoryIds = categoryRepository.findByActiveTrueOrderByNameAsc().stream()
                .map(ProductCategory::getId)
                .collect(Collectors.toSet());
        if (categoryId != null) {
            return activeCategoryIds.contains(categoryId)
                    ? cropRepository.findByActiveTrueAndCategoryIdOrderByNameAsc(categoryId)
                    : List.of();
        }
        return cropRepository.findByActiveTrueOrderByNameAsc().stream()
                .filter(crop -> crop.getCategoryId() == null || activeCategoryIds.contains(crop.getCategoryId()))
                .toList();
    }

    public List<CropCatalog> listAllCrops() {
        return cropRepository.findAllByOrderByNameAsc();
    }

    @Transactional
    public ProductCategory createCategory(CategoryRequest request) {
        String name = requireText(request == null ? null : request.getName(), "Category name is required");
        if (categoryRepository.existsByNameIgnoreCase(name)) {
            throw new ApiException(HttpStatus.CONFLICT, "Category already exists");
        }
        ProductCategory category = new ProductCategory();
        category.setName(name);
        category.setTamilName(trimToNull(request.getTamilName()));
        category.setDescription(trimToNull(request.getDescription()));
        category.setActive(request.getActive() == null ? Boolean.TRUE : request.getActive());
        return categoryRepository.save(category);
    }

    @Transactional
    public ProductCategory updateCategory(Long id, CategoryRequest request) {
        ProductCategory category = categoryRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Category not found"));
        String name = requireText(request == null ? null : request.getName(), "Category name is required");
        if (categoryRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new ApiException(HttpStatus.CONFLICT, "Another category with this name already exists");
        }
        String previousName = category.getName();
        category.setName(name);
        category.setTamilName(trimToNull(request.getTamilName()));
        category.setDescription(trimToNull(request.getDescription()));
        if (request.getActive() != null) {
            category.setActive(request.getActive());
        }
        ProductCategory saved = categoryRepository.save(category);
        if (!previousName.equalsIgnoreCase(saved.getName())) {
            List<CropCatalog> linkedCrops = cropRepository.findAll().stream()
                    .filter(crop -> id.equals(crop.getCategoryId()))
                    .toList();
            for (CropCatalog crop : linkedCrops) {
                crop.setCategoryName(saved.getName());
            }
            cropRepository.saveAll(linkedCrops);

            // Products store the category label denormalized; keep existing listings
            // searchable under the new name instead of leaving them on a stale label.
            List<Product> linkedProducts = productRepository.findByCategoryIgnoreCase(previousName);
            for (Product product : linkedProducts) {
                product.setCategory(saved.getName());
            }
            productRepository.saveAll(linkedProducts);
        }
        return saved;
    }

    @Transactional
    public ProductCategory setCategoryStatus(Long id, boolean active) {
        ProductCategory category = categoryRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Category not found"));
        category.setActive(active);
        return categoryRepository.save(category);
    }

    @Transactional
    public CropCatalog createCrop(CropCatalogRequest request) {
        String name = requireText(request == null ? null : request.getName(), "Crop name is required");
        if (cropRepository.existsByNameIgnoreCase(name)) {
            throw new ApiException(HttpStatus.CONFLICT, "Crop already exists");
        }
        CropCatalog crop = new CropCatalog();
        applyCropFields(crop, name, request);
        if (request.getActive() == null) {
            crop.setActive(Boolean.TRUE);
        }
        return cropRepository.save(crop);
    }

    @Transactional
    public CropCatalog updateCrop(Long id, CropCatalogRequest request) {
        CropCatalog crop = cropRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Crop not found"));
        String name = requireText(request == null ? null : request.getName(), "Crop name is required");
        if (cropRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new ApiException(HttpStatus.CONFLICT, "Another crop with this name already exists");
        }
        applyCropFields(crop, name, request);
        return cropRepository.save(crop);
    }

    @Transactional
    public CropCatalog setCropStatus(Long id, boolean active) {
        CropCatalog crop = cropRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Crop not found"));
        crop.setActive(active);
        return cropRepository.save(crop);
    }

    private void applyCropFields(CropCatalog crop, String name, CropCatalogRequest request) {
        if (request.getShelfLifeHours() == null || request.getShelfLifeHours() <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Shelf life hours must be greater than 0");
        }
        if (request.getMinPricePerKg() == null || request.getMinPricePerKg().compareTo(BigDecimal.ZERO) < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Minimum price per kg must be 0 or greater");
        }

        ProductCategory resolvedCategory = resolveCategory(request.getCategoryId(), request.getCategoryName());
        crop.setName(name);
        crop.setTamilName(trimToNull(request.getTamilName()));
        crop.setCategoryId(resolvedCategory == null ? null : resolvedCategory.getId());
        crop.setCategoryName(resolvedCategory == null ? trimToNull(request.getCategoryName()) : resolvedCategory.getName());
        String agmarknet = trimToNull(request.getAgmarknetCommodity());
        crop.setAgmarknetCommodity(agmarknet == null ? name : agmarknet);
        crop.setCommodityAliases(trimToNull(request.getCommodityAliases()));
        String unit = trimToNull(request.getDefaultUnit());
        crop.setDefaultUnit(unit == null ? "kg" : unit.toLowerCase());
        crop.setShelfLifeHours(request.getShelfLifeHours());
        crop.setMinPricePerKg(request.getMinPricePerKg());
        if (request.getActive() != null) {
            crop.setActive(request.getActive());
        }
    }

    private ProductCategory resolveCategory(Long categoryId, String categoryName) {
        if (categoryId != null) {
            return categoryRepository.findById(categoryId)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Category not found"));
        }
        if (StringUtils.hasText(categoryName)) {
            return categoryRepository.findByNameIgnoreCase(categoryName.trim()).orElse(null);
        }
        return null;
    }

    private String requireText(String value, String message) {
        if (!StringUtils.hasText(value)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, message);
        }
        return value.trim();
    }

    private String trimToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}
