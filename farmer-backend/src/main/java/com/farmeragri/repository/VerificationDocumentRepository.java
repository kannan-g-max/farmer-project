package com.farmeragri.repository;

import com.farmeragri.entity.VerificationDocument;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface VerificationDocumentRepository extends JpaRepository<VerificationDocument, Long> {
    List<VerificationDocument> findByOwnerRoleAndOwnerId(String ownerRole, Long ownerId);
}