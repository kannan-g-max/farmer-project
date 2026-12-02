package com.farmeragri.controller;

import com.farmeragri.dto.RegistrationReviewDetail;
import com.farmeragri.dto.RegistrationSummary;
import com.farmeragri.dto.RejectRegistrationRequest;
import com.farmeragri.dto.ReviewChecklist;
import com.farmeragri.service.RegistrationAdminService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class RegistrationAdminController {

    private final RegistrationAdminService registrationAdminService;

    @GetMapping("/api/admin/registrations")
    public ResponseEntity<List<RegistrationSummary>> pending(
            @RequestParam(required = false) String role,
            @RequestHeader("Authorization") String authorization) {
        return ResponseEntity.ok(registrationAdminService.pending(role, authorization));
    }

    @GetMapping("/api/admin/registrations/{role}/{id}")
    public ResponseEntity<RegistrationReviewDetail> detail(
            @PathVariable String role, @PathVariable Long id,
            @RequestHeader("Authorization") String authorization) {
        return ResponseEntity.ok(registrationAdminService.detail(role, id, authorization));
    }

    @PostMapping("/api/admin/registrations/{role}/{id}/approve")
    public ResponseEntity<RegistrationReviewDetail> approve(
            @PathVariable String role, @PathVariable Long id,
            @RequestBody ReviewChecklist checklist,
            @RequestHeader("Authorization") String authorization) {
        return ResponseEntity.ok(registrationAdminService.approve(role, id, checklist, authorization));
    }

    @PostMapping("/api/admin/registrations/{role}/{id}/reject")
    public ResponseEntity<RegistrationReviewDetail> reject(
            @PathVariable String role, @PathVariable Long id,
            @Valid @RequestBody RejectRegistrationRequest request,
            @RequestHeader("Authorization") String authorization) {
        return ResponseEntity.ok(registrationAdminService.reject(role, id, request.reason(), authorization));
    }
}