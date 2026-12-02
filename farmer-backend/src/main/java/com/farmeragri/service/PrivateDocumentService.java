package com.farmeragri.service;

import com.farmeragri.dto.DocumentResponse;
import com.farmeragri.entity.VerificationDocument;
import com.farmeragri.exception.ApiException;
import com.farmeragri.repository.VerificationDocumentRepository;
import com.farmeragri.security.JwtService;
import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PrivateDocumentService {

    private static final long MAX_BYTES = 5L * 1024 * 1024;

    private final VerificationDocumentRepository documentRepository;
    private final JwtService jwtService;

    @Value("${app.upload-dir:uploads}")
    private String uploadDirectory;

    @Value("${file.upload-dir:}")
    private String publicUploadDirectory;

    @Transactional
    public DocumentResponse store(String ownerRole, Long ownerId, String documentType, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "A verification document is required");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Documents must be 5 MB or smaller");
        }

        String originalName = sanitizeOriginalName(file.getOriginalFilename());
        String extension = StringUtils.getFilenameExtension(originalName);
        if (extension == null || !List.of("jpg", "png", "pdf").contains(extension.toLowerCase(Locale.ROOT))) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only JPG, PNG, and PDF documents are allowed");
        }
        String contentType = contentTypeFor(extension);
        if (!isContentTypeAllowed(file.getContentType(), contentType)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Document content does not match its file type");
        }

        String storageFileName = UUID.randomUUID() + "." + extension.toLowerCase(Locale.ROOT);
        Path root = privateRoot();
        Path target = root.resolve(storageFileName).normalize();
        if (!target.startsWith(root)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid document path");
        }

        try {
            Files.createDirectories(root);
            Files.copy(file.getInputStream(), target);
            VerificationDocument document = documentRepository.save(VerificationDocument.builder()
                    .ownerRole(ownerRole)
                    .ownerId(ownerId)
                    .documentType(documentType)
                    .storageFileName(storageFileName)
                    .originalName(originalName)
                    .contentType(contentType)
                    .build());
            return toResponse(document);
        } catch (IOException exception) {
            deleteQuietly(target);
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not store verification document");
        } catch (RuntimeException exception) {
            deleteQuietly(target);
            throw exception;
        }
    }

    public List<DocumentResponse> listForOwner(String ownerRole, Long ownerId) {
        return documentRepository.findByOwnerRoleAndOwnerId(ownerRole, ownerId).stream()
                .map(this::toResponse)
                .toList();
    }

    public PrivateDocumentService.Download getForRequester(Long documentId, String authorization) {
        Claims claims = claimsFromAuthorization(authorization);
        VerificationDocument document = documentRepository.findById(documentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Document not found"));
        String role = String.valueOf(claims.get("role"));
        Long requesterId = Long.valueOf(String.valueOf(claims.get("userId")));
        if (!"ADMIN".equals(role)
                && !(document.getOwnerRole().equals(role) && document.getOwnerId().equals(requesterId))) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Forbidden");
        }

        Path root = privateRoot();
        Path documentPath = root.resolve(document.getStorageFileName()).normalize();
        if (!documentPath.startsWith(root) || !Files.isRegularFile(documentPath)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Document file not found");
        }
        return new Download(documentPath, document.getContentType(), document.getOriginalName());
    }

    private Claims claimsFromAuthorization(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Unauthorized");
        }
        try {
            return jwtService.parseClaims(authorization.substring(7));
        } catch (RuntimeException exception) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Unauthorized");
        }
    }

    private DocumentResponse toResponse(VerificationDocument document) {
        return new DocumentResponse(document.getId(), document.getDocumentType(), document.getOriginalName(),
                document.getContentType(), "/api/verification-documents/" + document.getId());
    }

    private String sanitizeOriginalName(String originalFilename) {
        if (!StringUtils.hasText(originalFilename)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Document filename is required");
        }
        String baseName = originalFilename.replace('\\', '/');
        baseName = baseName.substring(baseName.lastIndexOf('/') + 1);
        String sanitized = baseName.replaceAll("[^A-Za-z0-9._ -]", "_").trim();
        if (sanitized.isBlank() || sanitized.equals(".") || sanitized.equals("..")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid document filename");
        }
        return sanitized.length() > 180 ? sanitized.substring(sanitized.length() - 180) : sanitized;
    }

    private String contentTypeFor(String extension) {
        return switch (extension.toLowerCase(Locale.ROOT)) {
            case "jpg" -> "image/jpeg";
            case "png" -> "image/png";
            case "pdf" -> "application/pdf";
            default -> throw new ApiException(HttpStatus.BAD_REQUEST, "Unsupported document type");
        };
    }

    private boolean isContentTypeAllowed(String provided, String expected) {
        return provided == null || provided.isBlank() || "application/octet-stream".equals(provided)
                || expected.equalsIgnoreCase(provided);
    }

    private void deleteQuietly(Path path) {
        try {
            Files.deleteIfExists(path);
        } catch (IOException ignored) {
        }
    }

    private Path privateRoot() {
        Path root = Paths.get(uploadDirectory).toAbsolutePath().normalize();
        if (StringUtils.hasText(publicUploadDirectory)) {
            Path publicRoot = Paths.get(publicUploadDirectory).toAbsolutePath().normalize();
            if (root.startsWith(publicRoot) || publicRoot.startsWith(root)) {
                throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR,
                        "Private document storage must be separate from public uploads");
            }
        }
        return root;
    }

    public record Download(Path path, String contentType, String originalName) {
    }
}