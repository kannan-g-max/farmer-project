package com.farmeragri.service;

import com.farmeragri.entity.VerificationDocument;
import com.farmeragri.exception.ApiException;
import com.farmeragri.repository.VerificationDocumentRepository;
import com.farmeragri.security.JwtService;
import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class PrivateDocumentAccessTest {

    @TempDir
    Path uploadDirectory;

    @Test
    void onlyOwnerOrAdminCanDownloadVerificationDocuments() throws Exception {
        VerificationDocumentRepository documents = mock(VerificationDocumentRepository.class);
        JwtService jwtService = mock(JwtService.class);
        PrivateDocumentService documentService = new PrivateDocumentService(documents, jwtService);
        ReflectionTestUtils.setField(documentService, "uploadDirectory", uploadDirectory.toString());
        VerificationDocument document = VerificationDocument.builder()
                .id(3L)
                .ownerRole("FARMER")
                .ownerId(17L)
                .documentType("ID_PROOF")
                .storageFileName("9f8c7c34-84ad-4ac5-9a7e-344e11234abc.pdf")
                .originalName("identity.pdf")
                .contentType("application/pdf")
                .build();
        Files.writeString(uploadDirectory.resolve(document.getStorageFileName()), "private");
        when(documents.findById(3L)).thenReturn(Optional.of(document));

        Claims otherFarmer = claims("FARMER", "18");
        Claims owner = claims("FARMER", "17");
        Claims admin = claims("ADMIN", "1");
        when(jwtService.parseClaims("other-token")).thenReturn(otherFarmer);
        when(jwtService.parseClaims("owner-token")).thenReturn(owner);
        when(jwtService.parseClaims("admin-token")).thenReturn(admin);

        ApiException exception = assertThrows(ApiException.class,
                () -> documentService.getForRequester(3L, "Bearer other-token"));
        assertEquals(403, exception.getStatus().value());
        assertEquals(document.getOriginalName(), documentService.getForRequester(3L, "Bearer owner-token").originalName());
        assertEquals(document.getOriginalName(), documentService.getForRequester(3L, "Bearer admin-token").originalName());
    }

    private Claims claims(String role, String userId) {
        Claims claims = mock(Claims.class);
        when(claims.get("role")).thenReturn(role);
        when(claims.get("userId")).thenReturn(userId);
        return claims;
    }
}