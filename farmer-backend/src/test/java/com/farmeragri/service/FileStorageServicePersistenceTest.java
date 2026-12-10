package com.farmeragri.service;

import com.farmeragri.dto.FileUploadResponse;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class FileStorageServicePersistenceTest {

    @TempDir
    Path persistentDirectory;

    @Test
    void imageRemainsReadableFromSameConfiguredDirectoryAfterServiceRecreation() throws Exception {
        byte[] image = new byte[]{(byte) 0xff, (byte) 0xd8, (byte) 0xff, 0x01};
        FileStorageService firstRun = serviceFor(persistentDirectory);
        FileUploadResponse uploaded = firstRun.storeImage(
                new MockMultipartFile("file", "tomato.jpg", "image/jpeg", image));

        FileStorageService afterRestart = serviceFor(persistentDirectory);
        Path persistedFile = afterRestart.getFilePath(uploaded.getFilename());

        assertTrue(Files.isRegularFile(persistedFile));
        assertArrayEquals(image, Files.readAllBytes(persistedFile));
        assertTrue(uploaded.getFileUrl().startsWith("/uploads/"));
    }

    private FileStorageService serviceFor(Path directory) {
        FileStorageService service = new FileStorageService();
        ReflectionTestUtils.setField(service, "uploadDir", directory.toString());
        return service;
    }
}