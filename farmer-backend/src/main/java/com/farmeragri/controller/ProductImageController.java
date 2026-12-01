package com.farmeragri.controller;

import com.farmeragri.service.FileStorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.nio.file.Path;
import java.util.Locale;
import java.util.concurrent.TimeUnit;

@RestController
@RequiredArgsConstructor
public class ProductImageController {

    private final FileStorageService fileStorageService;

    @GetMapping("/uploads/{filename:.+}")
    public ResponseEntity<byte[]> getProductImage(@PathVariable String filename) throws java.io.IOException {
        Path imagePath = fileStorageService.getFilePath(filename);
        String normalizedName = imagePath.getFileName().toString().toLowerCase(Locale.ROOT);
        MediaType contentType = normalizedName.endsWith(".png")
                ? MediaType.IMAGE_PNG
                : normalizedName.endsWith(".jpg") || normalizedName.endsWith(".jpeg")
                    ? MediaType.IMAGE_JPEG
                    : MediaType.APPLICATION_OCTET_STREAM;
        return ResponseEntity.ok()
                .contentType(contentType)
                .cacheControl(CacheControl.maxAge(1, TimeUnit.HOURS).cachePublic())
                .body(java.nio.file.Files.readAllBytes(imagePath));
    }
}