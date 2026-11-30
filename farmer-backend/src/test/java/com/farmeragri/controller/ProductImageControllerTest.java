package com.farmeragri.controller;

import com.farmeragri.exception.ApiException;
import com.farmeragri.exception.GlobalExceptionHandler;
import com.farmeragri.service.FileStorageService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ProductImageController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
@ContextConfiguration(classes = com.example.farmer_backend.FarmerBackendApplication.class)
class ProductImageControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private FileStorageService fileStorageService;

    @TempDir
    Path tempDirectory;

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