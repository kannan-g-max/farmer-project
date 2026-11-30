package com.farmeragri.controller;

import com.farmeragri.service.PrivateDocumentService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;

@RestController
@RequiredArgsConstructor
public class VerificationDocumentController {

    private final PrivateDocumentService documentService;

    @GetMapping("/api/verification-documents/{documentId}")
    public ResponseEntity<Resource> download(@PathVariable Long documentId,
                                             @RequestHeader("Authorization") String authorization) {
        PrivateDocumentService.Download document = documentService.getForRequester(documentId, authorization);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(document.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(document.originalName(), StandardCharsets.UTF_8).build().toString())
                .body(new FileSystemResource(document.path()));
    }
}