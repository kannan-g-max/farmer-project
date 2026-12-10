package com.farmeragri.service;

import com.farmeragri.entity.FarmerUser;
import com.farmeragri.entity.PublicUser;
import com.farmeragri.entity.Rider;
import com.farmeragri.exception.ApiException;
import com.farmeragri.repository.FarmerUserRepository;
import com.farmeragri.repository.PublicUserRepository;
import com.farmeragri.repository.RiderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AccountApprovalService {

    private final FarmerUserRepository farmerRepository;
    private final PublicUserRepository publicUserRepository;
    private final RiderRepository riderRepository;

    public void requireApprovedFarmer(FarmerUser farmer) {
        requireApproved(farmer.getStatus());
    }

    public void requireApprovedVendor(PublicUser vendor) {
        requireApproved(vendor.getStatus());
    }

    public void requireApprovedRider(Rider rider) {
        requireApproved(rider.getStatus());
    }

    public void requireApproved(String role, Long id) {
        String status = switch (role) {
            case "FARMER" -> farmerRepository.findById(id).map(FarmerUser::getStatus).orElse(null);
            case "PUBLIC", "VENDOR" -> publicUserRepository.findById(id).map(PublicUser::getStatus).orElse(null);
            case "DELIVERY", "RIDER" -> riderRepository.findById(id).map(Rider::getStatus).orElse(null);
            default -> null;
        };
        if (status == null) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Account not found");
        }
        requireApproved(status);
    }

    private void requireApproved(String status) {
        if (!"APPROVED".equalsIgnoreCase(status)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Account must be approved before this action");
        }
    }
}