package com.farmeragri.controller;

import com.farmeragri.exception.ApiException;
import com.farmeragri.exception.GlobalExceptionHandler;
import com.farmeragri.service.FileStorageService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.mockito.Mockito.when;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class ProductImageControllerTest {

    private MockMvc mockMvc;

    @Mock
    private FileStorageService fileStorageService;

    @TempDir
    Path tempDirectory;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(new ProductImageController(fileStorageService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void servesAnExistingProductImage() throws Exception {
        Path image = tempDirectory.resolve("tomato.jpg");
        byte[] imageBytes = new byte[]{(byte) 0xff, (byte) 0xd8, (byte) 0xff};
        Files.write(image, imageBytes);
        when(fileStorageService.getFilePath("tomato.jpg")).thenReturn(image);
        mockMvc.perform(get("/uploads/tomato.jpg"))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/jpeg"))
                .andExpect(content().bytes(imageBytes));
    }

    @Test
    void returnsNotFoundWhenTheStoredImageIsMissing() throws Exception {
        when(fileStorageService.getFilePath("missing.jpg"))
                .thenThrow(new ApiException(HttpStatus.NOT_FOUND, "Image not found"));

        mockMvc.perform(get("/uploads/missing.jpg"))
                .andExpect(status().isNotFound());
    }
}