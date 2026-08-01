package com.notshahrad.ecommerce.util;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class FileStorageServiceTest {

    @Test
    void saveFileStoresImageAndReturnsRelativeUrl() throws IOException {
        Path tempDir = Files.createTempDirectory("upload-test");
        FileStorageService service = new FileStorageService();
        ReflectionTestUtils.setField(service, "uploadDir", tempDir.toString());

        MockMultipartFile file = new MockMultipartFile("file", "image.png", "image/png", "data".getBytes(StandardCharsets.UTF_8));

        String url = service.saveFile(file);

        assertTrue(url.startsWith("/uploads/"));
        assertTrue(Files.exists(tempDir.resolve(url.substring(url.lastIndexOf('/') + 1))));

        Files.deleteIfExists(tempDir.resolve(url.substring(url.lastIndexOf('/') + 1)));
        Files.deleteIfExists(tempDir);
    }

    @Test
    void saveFileRejectsEmptyFiles() {
        FileStorageService service = new FileStorageService();
        MockMultipartFile file = new MockMultipartFile("file", "", "image/png", new byte[0]);

        assertThrows(IllegalArgumentException.class, () -> service.saveFile(file));
    }

    @Test
    void saveFileRejectsUnsupportedExtension() {
        FileStorageService service = new FileStorageService();
        MockMultipartFile file = new MockMultipartFile("file", "archive.txt", "text/plain", "data".getBytes(StandardCharsets.UTF_8));

        assertThrows(IllegalArgumentException.class, () -> service.saveFile(file));
    }

    @Test
    void deleteFileRemovesExistingFile() throws IOException {
        Path tempDir = Files.createTempDirectory("upload-delete-test");
        FileStorageService service = new FileStorageService();
        ReflectionTestUtils.setField(service, "uploadDir", tempDir.toString());

        Path filePath = tempDir.resolve("demo.png");
        Files.writeString(filePath, "demo");

        service.deleteFile("/uploads/demo.png");

        assertFalse(Files.exists(filePath));
        Files.deleteIfExists(tempDir);
    }
}
