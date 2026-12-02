package com.farmeragri.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "public_users")
public class PublicUser {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String password;

    @Column
    private String shopName;

    @Column
    private String shopAddress;

    @Column(length = 20)
    private String gstin;

    @Builder.Default
    @Column(nullable = false, columnDefinition = "VARCHAR(20) DEFAULT 'APPROVED'")
    private String status = "APPROVED";

    @Column(columnDefinition = "TEXT")
    private String rejectionReason;

    @Column
    private String reviewedBy;

    @Column
    private LocalDateTime reviewedAt;

    @Column(nullable = false, columnDefinition = "VARCHAR(20) DEFAULT 'PUBLIC'")
    private String role;

    @Column(columnDefinition = "BOOLEAN DEFAULT true")
    private Boolean active;

    @Column(unique = true)
    private String phone;

    @Column
    private String location;

    @Column
    private Double latitude;

    @Column
    private Double longitude;

    @Column(columnDefinition = "TEXT")
    private String bio;

    @Column(columnDefinition = "LONGTEXT")
    private String profileImage;

    @Column
    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        if (role == null) {
            role = "PUBLIC";
        }
        if (active == null) {
            active = Boolean.TRUE;
        }
        if (status == null) {
            status = "APPROVED";
        }
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }
}
