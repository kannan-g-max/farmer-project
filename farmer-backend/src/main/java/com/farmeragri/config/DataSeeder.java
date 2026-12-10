package com.farmeragri.config;

import com.farmeragri.entity.FarmerUser;
import com.farmeragri.entity.AdminUser;
import com.farmeragri.entity.Product;
import com.farmeragri.entity.ProductCategory;
import com.farmeragri.entity.CropCatalog;
import com.farmeragri.entity.PublicUser;
import com.farmeragri.entity.Rider;
import com.farmeragri.repository.AdminUserRepository;
import com.farmeragri.repository.FarmerUserRepository;
import com.farmeragri.repository.ProductCategoryRepository;
import com.farmeragri.repository.ProductRepository;
import com.farmeragri.repository.CropCatalogRepository;
import com.farmeragri.repository.PublicUserRepository;
import com.farmeragri.repository.RiderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Configuration
@RequiredArgsConstructor
public class DataSeeder {

    private final PasswordEncoder passwordEncoder;

    @Bean
    CommandLineRunner seedUsers(FarmerUserRepository farmerUserRepository,
                                PublicUserRepository publicUserRepository,
                                RiderRepository riderRepository,
                                AdminUserRepository adminUserRepository,
                                ProductRepository productRepository,
                                ProductCategoryRepository productCategoryRepository,
                                CropCatalogRepository cropCatalogRepository) {
        return args -> {
            Map<String, ProductCategory> categories = seedCategories(productCategoryRepository);
            seedCrops(cropCatalogRepository, categories);
            if (adminUserRepository.findByAdminId("ADMIN001").isEmpty()) {
                adminUserRepository.save(AdminUser.builder()
                        .adminId("ADMIN001")
                        .email("admin@example.com")
                        .name("System Admin")
                        .password(passwordEncoder.encode("Admin@123"))
                        .role("ADMIN")
                        .status("APPROVED")
                        .active(true)
                        .build());
            }
            AdminUser admin = adminUserRepository.findByAdminId("ADMIN001").orElseThrow();
            if (admin.getStatus() == null) {
                admin.setStatus("APPROVED");
                adminUserRepository.save(admin);
            }

            FarmerUser farmer;
            if (farmerUserRepository.findByFarmerId("FARM001").isEmpty()) {
                farmer = farmerUserRepository.save(FarmerUser.builder()
                        .farmerId("FARM001")
                        .name("Kannan")
                        .password(passwordEncoder.encode("Farmer@123"))
                        .role("FARMER")
                        .status("APPROVED")
                        .active(true)
                        .district("Madurai")
                        .location("Madurai, TN")
                        .latitude(9.925201)
                        .longitude(78.119775)
                        .totalSales(0.0)
                        .rating(0.0)
                        .bio("Fresh harvest from my farm")
                        .build());
            } else {
                farmer = farmerUserRepository.findByFarmerId("FARM001").orElseThrow();
            }
            boolean farmerChanged = false;
            if (farmer.getStatus() == null) {
                farmer.setStatus("APPROVED");
                farmerChanged = true;
            }
            if (farmer.getDistrict() == null && farmer.getLocation() != null && !farmer.getLocation().isBlank()) {
                farmer.setDistrict(farmer.getLocation().split(",", 2)[0].trim());
                farmerChanged = true;
            }
            if (farmerChanged) {
                farmer = farmerUserRepository.save(farmer);
            }

            PublicUser publicUser;
            if (publicUserRepository.findByEmail("public@example.com").isEmpty()) {
                publicUser = publicUserRepository.save(PublicUser.builder()
                        .email("public@example.com")
                        .name("Public User")
                        .password(passwordEncoder.encode("Public@123"))
                        .role("PUBLIC")
                        .status("APPROVED")
                        .active(true)
                        .location("Anna Nagar, Madurai, TN")
                        .latitude(9.880411)
                        .longitude(78.115143)
                        .build());
            } else {
                publicUser = publicUserRepository.findByEmail("public@example.com").orElseThrow();
            }
            if (publicUser.getStatus() == null) {
                publicUser.setStatus("APPROVED");
                publicUserRepository.save(publicUser);
            }

            Rider rider;
            if (riderRepository.findByRiderId("RIDER001").isEmpty()) {
                rider = riderRepository.save(Rider.builder()
                        .riderId("RIDER001")
                        .name("Rider User")
                        .password(passwordEncoder.encode("Rider@123"))
                        .role("DELIVERY")
                        .status("APPROVED")
                        .active(true)
                        .location("Simmakkal, Madurai, TN")
                        .latitude(9.924000)
                        .longitude(78.118000)
                        .build());
            } else {
                rider = riderRepository.findByRiderId("RIDER001").orElseThrow();
            }
            if (rider.getStatus() == null) {
                rider.setStatus("APPROVED");
                riderRepository.save(rider);
            }

            if (productRepository.findByFarmerId(farmer.getId()).isEmpty()) {
                productRepository.save(Product.builder()
                        .farmerId(farmer.getId())
                        .name("Fresh Spinach")
                    .quantity(25.0)
                    .unit("kg")
                        .price(25.0)
                    .category("Vegetables")
                        .description("Organic fresh spinach")
                        .imageUrl(null)
                        .build());
            }
        };
    }

    private Map<String, ProductCategory> seedCategories(ProductCategoryRepository categoryRepository) {
        record CategorySeed(String name, String tamilName, String description) { }
        List<CategorySeed> seeds = List.of(
                new CategorySeed("Cereals", "தானியங்கள்", "Staple grain crops such as rice, wheat, maize, millets, and barley"),
                new CategorySeed("Pulses", "பருப்பு வகைகள்", "Protein-rich legumes and lentils"),
                new CategorySeed("Oilseeds", "எண்ணெய் வித்துக்கள்", "Edible and industrial oilseed crops"),
                new CategorySeed("Vegetables", "காய்கறிகள்", "Fresh farm vegetables"),
                new CategorySeed("Fruits", "பழங்கள்", "Fresh orchard and tropical fruits"),
                new CategorySeed("Spices", "மசாலாப் பொருட்கள்", "Aromatic spices and condiments"),
                new CategorySeed("Commercial Crops", "வணிகப் பயிர்கள்", "Fibre and cash crops"),
                new CategorySeed("Plantation Crops", "தோட்டப் பயிர்கள்", "Estate and plantation produce")
        );
        Map<String, ProductCategory> result = new LinkedHashMap<>();
        for (CategorySeed seed : seeds) {
            // Seed only once. An admin may rename a seeded category or clear its translated
            // name; startup must not recreate the old row or restore edited values.
            ProductCategory category = categoryRepository.findByNameIgnoreCase(seed.name())
                    .orElseGet(() -> categoryRepository.findByTamilNameIgnoreCase(seed.tamilName())
                            .orElseGet(ProductCategory::new));
            if (category.getId() == null) {
                category.setName(seed.name());
                category.setTamilName(seed.tamilName());
                category.setDescription(seed.description());
                category.setActive(Boolean.TRUE);
                category = categoryRepository.save(category);
            }
            result.put(seed.name(), category);
        }
        return result;
    }

    private void seedCrops(CropCatalogRepository cropCatalogRepository, Map<String, ProductCategory> categories) {
        record CropSeed(String name, String tamilName, String category, String commodity, String aliases,
                        int shelfLifeHours, String minimumPerKg) { }
        List<CropSeed> seeds = List.of(
                // Cereals
                new CropSeed("Rice", "அரிசி", "Cereals", "Rice", "Paddy(Dhan)(Common),Paddy(Dhan)(Basmati),Rice", 4320, "32.00"),
                new CropSeed("Wheat", "கோதுமை", "Cereals", "Wheat", "Wheat,Lokwan", 4320, "24.00"),
                new CropSeed("Maize", "மக்காச்சோளம்", "Cereals", "Maize", "Maize", 2160, "18.00"),
                new CropSeed("Millets", "சிறுதானியங்கள்", "Cereals", "Bajra(Pearl Millet/Cumbu)", "Bajra(Pearl Millet/Cumbu),Ragi (Finger Millet),Jowar(Sorghum),Foxtail Millet", 4320, "26.00"),
                new CropSeed("Barley", "பார்லி", "Cereals", "Barley (Jau)", "Barley (Jau),Barley", 4320, "22.00"),
                // Pulses
                new CropSeed("Black Gram", "உளுந்து", "Pulses", "Black Gram (Urd Beans)(Whole)", "Black Gram (Urd Beans)(Whole),Black Gram Dal (Urd Dal)", 4320, "65.00"),
                new CropSeed("Green Gram", "பாசிப்பயறு", "Pulses", "Green Gram (Moong)(Whole)", "Green Gram (Moong)(Whole),Green Gram Dal (Moong Dal)", 4320, "68.00"),
                new CropSeed("Red Gram", "துவரம் பருப்பு", "Pulses", "Arhar (Tur/Red Gram)(Whole)", "Arhar (Tur/Red Gram)(Whole),Arhar Dal(Tur Dal),Red Gram", 4320, "70.00"),
                new CropSeed("Chickpeas", "கொண்டைக்கடலை", "Pulses", "Bengal Gram(Gram)(Whole)", "Bengal Gram(Gram)(Whole),Kabuli Chana(Chickpeas-White),Bengal Gram Dal (Chana Dal)", 4320, "55.00"),
                new CropSeed("Lentils", "மசூர் பருப்பு", "Pulses", "Lentil (Masur)(Whole)", "Lentil (Masur)(Whole),Masur Dal", 4320, "60.00"),
                // Oilseeds
                new CropSeed("Groundnut", "நிலக்கடலை", "Oilseeds", "Groundnut", "Groundnut,Groundnut (Split),Ground Nut Seed", 2160, "55.00"),
                new CropSeed("Sesame", "எள்", "Oilseeds", "Sesamum(Sesame,Gingelly,Til)", "Sesamum(Sesame,Gingelly,Til),Sesame", 4320, "90.00"),
                new CropSeed("Sunflower", "சூரியகாந்தி", "Oilseeds", "Sunflower", "Sunflower,Sunflower Seed", 2160, "45.00"),
                new CropSeed("Mustard", "கடுகு", "Oilseeds", "Mustard", "Mustard,Mustard Oil", 4320, "50.00"),
                new CropSeed("Soybean", "சோயாபீன்", "Oilseeds", "Soyabean", "Soyabean,Soybean", 4320, "40.00"),
                // Vegetables
                new CropSeed("Tomato", "தக்காளி", "Vegetables", "Tomato", "Tomato", 72, "10.00"),
                new CropSeed("Onion", "வெங்காயம்", "Vegetables", "Onion", "Onion,Onion Green", 720, "15.00"),
                new CropSeed("Potato", "உருளைக்கிழங்கு", "Vegetables", "Potato", "Potato", 720, "12.00"),
                new CropSeed("Brinjal", "கத்திரிக்காய்", "Vegetables", "Brinjal", "Brinjal", 72, "12.00"),
                new CropSeed("Bhindi", "வெண்டைக்காய்", "Vegetables", "Bhindi(Ladies Finger)", "Bhindi(Ladies Finger),Bhindi", 48, "15.00"),
                new CropSeed("Drumstick", "முருங்கைக்காய்", "Vegetables", "Drumstick", "Drumstick", 96, "20.00"),
                new CropSeed("Carrot", "கேரட்", "Vegetables", "Carrot", "Carrot", 240, "18.00"),
                new CropSeed("Cabbage", "முட்டைக்கோஸ்", "Vegetables", "Cabbage", "Cabbage", 168, "12.00"),
                new CropSeed("Cauliflower", "காலிஃபிளவர்", "Vegetables", "Cauliflower", "Cauliflower", 120, "15.00"),
                new CropSeed("Beans", "பீன்ஸ்", "Vegetables", "French Beans (Frasbean)", "French Beans (Frasbean),Beans,Cluster beans,Cowpea(Veg)", 96, "25.00"),
                new CropSeed("Green Chilli", "பச்சை மிளகாய்", "Vegetables", "Green Chilli", "Green Chilli,Chilli Red", 120, "25.00"),
                // Fruits
                new CropSeed("Banana", "வாழைப்பழம்", "Fruits", "Banana", "Banana,Banana - Green", 120, "20.00"),
                new CropSeed("Mango", "மாம்பழம்", "Fruits", "Mango", "Mango,Mango (Raw-Ripe)", 120, "30.00"),
                new CropSeed("Coconut", "தேங்காய்", "Fruits", "Coconut", "Coconut,Tender Coconut", 720, "25.00"),
                new CropSeed("Papaya", "பப்பாளி", "Fruits", "Papaya", "Papaya,Papaya (Raw)", 96, "15.00"),
                new CropSeed("Guava", "கொய்யா", "Fruits", "Guava", "Guava", 96, "22.00"),
                new CropSeed("Grapes", "திராட்சை", "Fruits", "Grapes", "Grapes", 96, "40.00"),
                new CropSeed("Watermelon", "தர்பூசணி", "Fruits", "Water Melon", "Water Melon,Watermelon", 168, "10.00"),
                new CropSeed("Pomegranate", "மாதுளை", "Fruits", "Pomegranate", "Pomegranate", 240, "60.00"),
                // Spices
                new CropSeed("Turmeric", "மஞ்சள்", "Spices", "Turmeric", "Turmeric,Turmeric (raw)", 4320, "75.00"),
                new CropSeed("Pepper", "மிளகு", "Spices", "Black Pepper", "Black Pepper,Pepper garbled,Pepper ungarbled", 8760, "350.00"),
                new CropSeed("Ginger", "இஞ்சி", "Spices", "Ginger(Green)", "Ginger(Green),Ginger(Dry)", 720, "45.00"),
                new CropSeed("Garlic", "பூண்டு", "Spices", "Garlic", "Garlic", 2160, "60.00"),
                new CropSeed("Cardamom", "ஏலக்காய்", "Spices", "Cardamoms", "Cardamoms,Cardamom", 4320, "750.00"),
                new CropSeed("Coriander", "கொத்தமல்லி", "Spices", "Coriander(Leaves)", "Coriander(Leaves),Corriander seed", 48, "20.00"),
                // Commercial Crops
                new CropSeed("Cotton", "பருத்தி", "Commercial Crops", "Cotton", "Cotton,Cotton Seed", 4320, "55.00"),
                new CropSeed("Sugarcane", "கரும்பு", "Commercial Crops", "Sugarcane", "Sugarcane", 120, "3.00"),
                new CropSeed("Jute", "சணல்", "Commercial Crops", "Jute", "Jute", 4320, "40.00"),
                new CropSeed("Tobacco", "புகையிலை", "Commercial Crops", "Tobacco", "Tobacco", 4320, "90.00"),
                // Plantation Crops
                new CropSeed("Tea", "தேயிலை", "Plantation Crops", "Tea", "Tea", 8760, "120.00"),
                new CropSeed("Coffee", "காபி", "Plantation Crops", "Coffee", "Coffee", 8760, "180.00"),
                new CropSeed("Rubber", "ரப்பர்", "Plantation Crops", "Rubber", "Rubber", 8760, "140.00")
        );

        for (CropSeed seed : seeds) {
            ProductCategory cat = categories.get(seed.category());
            // Preserve admin edits after the first seed. Name, Tamil name and Agmarknet
            // commodity are the stable identifiers used to find an already-seeded crop.
            CropCatalog crop = cropCatalogRepository.findByNameIgnoreCase(seed.name())
                    .orElseGet(() -> cropCatalogRepository.findByTamilNameIgnoreCase(seed.tamilName())
                            .orElseGet(() -> cropCatalogRepository.findByAgmarknetCommodityIgnoreCase(seed.commodity())
                                    .orElseGet(CropCatalog::new)));
            if (crop.getId() == null) {
                crop.setName(seed.name());
                crop.setTamilName(seed.tamilName());
                crop.setShelfLifeHours(seed.shelfLifeHours());
                crop.setMinPricePerKg(new BigDecimal(seed.minimumPerKg()));
                crop.setActive(true);
                crop.setDefaultUnit("kg");
                crop.setAgmarknetCommodity(seed.commodity());
                crop.setCommodityAliases(seed.aliases());
                if (cat != null) {
                    crop.setCategoryId(cat.getId());
                    crop.setCategoryName(cat.getName());
                }
                cropCatalogRepository.save(crop);
            }
        }
    }
}
