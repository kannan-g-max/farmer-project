package com.farmeragri.repository;

import com.farmeragri.entity.AdminUser;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AdminUserRepository extends JpaRepository<AdminUser, Long> {
    Optional<AdminUser> findByAdminId(String adminId);
    Optional<AdminUser> findByEmail(String email);
    boolean existsByEmailIgnoreCase(String email);
}