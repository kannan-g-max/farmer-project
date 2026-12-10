package com.farmeragri.service;

import com.farmeragri.dto.DocumentResponse;
import com.farmeragri.dto.FarmerRegistrationRequest;
import com.farmeragri.dto.RegistrationResponse;
import com.farmeragri.dto.RiderRegistrationRequest;
import com.farmeragri.dto.VendorRegistrationRequest;
import com.farmeragri.entity.FarmerUser;
import com.farmeragri.entity.PublicUser;
import com.farmeragri.entity.Rider;
import com.farmeragri.entity.RiderVehicle;
import com.farmeragri.exception.ApiException;
import com.farmeragri.repository.AdminUserRepository;
import com.farmeragri.repository.FarmerUserRepository;
import com.farmeragri.repository.MandiMarketRepository;
import com.farmeragri.repository.PublicUserRepository;
import com.farmeragri.repository.RiderRepository;
import com.farmeragri.repository.RiderVehicleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class RegistrationService {

    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Pattern PHONE = Pattern.compile("^[6-9][0-9]{9}$");
    private static final Pattern GSTIN = Pattern.compile("^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$");
    private static final Pattern INDIAN_VEHICLE_NUMBER = Pattern.compile(
            "^[A-Z]{2}[ -]?[0-9]{1,2}[ -]?(?:[A-Z]{1,3}[ -]?)?[0-9]{4}$");
    private static final List<String> TAMIL_NADU_DISTRICTS = List.of(
            "Ariyalur", "Chengalpattu", "Chennai", "Coimbatore", "Cuddalore", "Dharmapuri", "Dindigul",
            "Erode", "Kallakurichi", "Kancheepuram", "Kanniyakumari", "Karur", "Krishnagiri", "Madurai",
            "Mayiladuthurai", "Nagapattinam", "Namakkal", "Nilgiris", "Perambalur", "Pudukkottai",
            "Ramanathapuram", "Ranipet", "Salem", "Sivaganga", "Tenkasi", "Thanjavur", "Theni",
            "Thoothukudi", "Tiruchirappalli", "Tirunelveli", "Tirupathur", "Tiruppur", "Tiruvallur",
            "Tiruvannamalai", "Tiruvarur", "Vellore", "Viluppuram", "Virudhunagar");

    private final FarmerUserRepository farmerRepository;
    private final PublicUserRepository publicUserRepository;
    private final RiderRepository riderRepository;
    private final AdminUserRepository adminRepository;
    private final RiderVehicleRepository vehicleRepository;
    private final MandiMarketRepository marketRepository;
    private final PasswordEncoder passwordEncoder;
    private final PrivateDocumentService documentService;
    private final LocationService locationService;

    @Transactional
    public RegistrationResponse registerFarmer(FarmerRegistrationRequest request) {
        requireText(request.getName(), "Name is required");
        validateContact(request.getEmail(), request.getPhone(), request.getPassword());
        requireText(request.getDistrict(), "District is required");
        requireText(request.getVillage(), "Village is required");
        validateDistrict(request.getDistrict());
        rejectDuplicateContact(request.getEmail(), request.getPhone());

        FarmerUser farmer = FarmerUser.builder()
                .farmerId(newIdentifier("FARM"))
                .name(request.getName().trim())
                .email(normalizeEmail(request.getEmail()))
                .phone(request.getPhone().trim())
                .district(request.getDistrict().trim())
                .village(request.getVillage().trim())
                .location(request.getVillage().trim() + ", " + request.getDistrict().trim() + ", Tamil Nadu")
                .password(passwordEncoder.encode(request.getPassword()))
                .role("FARMER")
                .status("PENDING")
                .active(true)
                .build();
        farmer = farmerRepository.save(farmer);
        locationService.saveRegistrationLocation("FARMER", farmer.getId(), request.getLatitude(), request.getLongitude());
        documentService.store("FARMER", farmer.getId(), "ID_PROOF", request.getIdProof());
        return new RegistrationResponse(farmer.getFarmerId(), "FARMER", "PENDING",
                "Registration received. Your account is waiting for admin approval.");
    }

    @Transactional
    public RegistrationResponse registerVendor(VendorRegistrationRequest request) {
        requireText(request.getShopName(), "Shop or business name is required");
        requireText(request.getShopAddress(), "Shop address is required");
        validateContact(request.getEmail(), request.getPhone(), request.getPassword());
        if (StringUtils.hasText(request.getGstin()) && !GSTIN.matcher(request.getGstin().trim().toUpperCase(Locale.ROOT)).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "GSTIN format is invalid");
        }
        rejectDuplicateContact(request.getEmail(), request.getPhone());

        PublicUser vendor = publicUserRepository.save(PublicUser.builder()
                .email(normalizeEmail(request.getEmail()))
                .name(request.getShopName().trim())
                .shopName(request.getShopName().trim())
                .shopAddress(request.getShopAddress().trim())
                .location(request.getShopAddress().trim())
                .phone(request.getPhone().trim())
                .gstin(StringUtils.hasText(request.getGstin()) ? request.getGstin().trim().toUpperCase(Locale.ROOT) : null)
                .password(passwordEncoder.encode(request.getPassword()))
                .role("PUBLIC")
                .status("PENDING")
                .active(true)
                .build());
            locationService.saveRegistrationLocation("VENDOR", vendor.getId(), request.getLatitude(), request.getLongitude());
        documentService.store("PUBLIC", vendor.getId(), "SHOP_DOCUMENT", request.getShopDocument());
        return new RegistrationResponse(vendor.getEmail(), "PUBLIC", "PENDING",
                "Registration received. Your account is waiting for admin approval.");
    }

    @Transactional
    public RegistrationResponse registerRider(RiderRegistrationRequest request) {
        requireText(request.getName(), "Name is required");
        validateContact(request.getEmail(), request.getPhone(), request.getPassword());
        requireText(request.getDrivingLicenceNumber(), "Driving licence number is required");
        if (request.getLicenceExpiry() == null || !request.getLicenceExpiry().isAfter(LocalDate.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Driving licence expiry must be in the future");
        }
        requireText(request.getVehicleRegistrationNumber(), "Vehicle registration number is required");
        String registrationNumber = request.getVehicleRegistrationNumber().replaceAll("\\s+", "").toUpperCase(Locale.ROOT);
        if (!INDIAN_VEHICLE_NUMBER.matcher(registrationNumber).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Vehicle registration number format is invalid");
        }
        if (request.getVehicleType() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Vehicle type is required");
        }
        if (request.getMaxPayloadKg() == null || request.getMaxPayloadKg().signum() <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Maximum payload must be greater than zero");
        }
        rejectDuplicateContact(request.getEmail(), request.getPhone());
        if (vehicleRepository.existsByRegistrationNumberIgnoreCase(registrationNumber)) {
            throw new ApiException(HttpStatus.CONFLICT, "Vehicle registration number is already registered");
        }

        Rider rider = riderRepository.save(Rider.builder()
                .riderId(newIdentifier("RIDER"))
                .name(request.getName().trim())
                .email(normalizeEmail(request.getEmail()))
                .phone(request.getPhone().trim())
                .drivingLicenceNumber(request.getDrivingLicenceNumber().trim())
                .licenceExpiry(request.getLicenceExpiry())
                .password(passwordEncoder.encode(request.getPassword()))
                .role("DELIVERY")
                .status("PENDING")
                .active(true)
                .build());
            locationService.saveRegistrationLocation("RIDER", rider.getId(), request.getLatitude(), request.getLongitude());
        vehicleRepository.save(RiderVehicle.builder()
                .riderId(rider.getId())
                .vehicleType(request.getVehicleType())
                .registrationNumber(registrationNumber)
                .maxPayloadKg(request.getMaxPayloadKg())
                .verified(false)
                .build());
        documentService.store("DELIVERY", rider.getId(), "DRIVING_LICENCE", request.getLicencePhoto());
        documentService.store("DELIVERY", rider.getId(), "VEHICLE_RC", request.getRcPhoto());
        return new RegistrationResponse(rider.getRiderId(), "DELIVERY", "PENDING",
                "Registration received. Your account is waiting for admin approval.");
    }

    public List<String> districts() {
        List<String> districts = marketRepository.findDistinctDistrictsByState("Tamil Nadu");
        return districts.isEmpty() ? TAMIL_NADU_DISTRICTS : districts;
    }

    private void validateDistrict(String district) {
        if (districts().stream().noneMatch(value -> value.equalsIgnoreCase(district.trim()))) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Select a valid Tamil Nadu district");
        }
    }

    private void validateContact(String email, String phone, String password) {
        requireText(email, "Email is required");
        requireText(phone, "Phone is required");
        requireText(password, "Password is required");
        if (!EMAIL.matcher(email.trim()).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Email format is invalid");
        }
        if (!PHONE.matcher(phone.trim()).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Phone must be a valid 10-digit Indian number");
        }
        if (password.length() < 8) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Password must be at least 8 characters");
        }
    }

    private void rejectDuplicateContact(String email, String phone) {
        String normalizedEmail = normalizeEmail(email);
        if (farmerRepository.findByEmailIgnoreCase(normalizedEmail).isPresent()
                || publicUserRepository.existsByEmailIgnoreCase(normalizedEmail)
                || riderRepository.findByEmailIgnoreCase(normalizedEmail).isPresent()
                || adminRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ApiException(HttpStatus.CONFLICT, "Email is already registered");
        }
        if (farmerRepository.existsByPhone(phone.trim()) || publicUserRepository.existsByPhone(phone.trim())
                || riderRepository.existsByPhone(phone.trim())) {
            throw new ApiException(HttpStatus.CONFLICT, "Phone is already registered");
        }
    }

    private String newIdentifier(String prefix) {
        return prefix + UUID.randomUUID().toString().replace("-", "").substring(0, 10).toUpperCase(Locale.ROOT);
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private void requireText(String value, String message) {
        if (!StringUtils.hasText(value)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, message);
        }
    }
}