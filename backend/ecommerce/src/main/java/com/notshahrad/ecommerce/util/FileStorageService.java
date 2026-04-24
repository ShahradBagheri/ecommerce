package com.notshahrad.ecommerce.util;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

@Service
public class FileStorageService {

    @Value("${file.upload-dir:uploads/}")
    private String uploadDir;

    @Value("${server.servlet.context-path:}")
    private String contextPath;

    @Value("${server.port:8080}")
    private String serverPort;

    public String saveFile(MultipartFile file) throws IOException {
        if (file.isEmpty()) {
            throw new IllegalArgumentException("File is empty");
        }

        // Validate file extension
        String filename = file.getOriginalFilename();
        if (filename == null || !isValidImageFile(filename)) {
            throw new IllegalArgumentException("Invalid file type. Only images are allowed.");
        }

        // Create upload directory if it doesn't exist
        File uploadDirectory = new File(uploadDir);
        if (!uploadDirectory.exists()) {
            uploadDirectory.mkdirs();
        }

        // Generate unique filename
        String fileExtension = getFileExtension(filename);
        String uniqueFilename = UUID.randomUUID() + "." + fileExtension;
        Path filePath = Paths.get(uploadDir, uniqueFilename);

        // Save file
        Files.write(filePath, file.getBytes());

        // Return URL
        return generateFileUrl(uniqueFilename);
    }

    public void deleteFile(String fileUrl) {
        if (fileUrl == null || fileUrl.isEmpty()) {
            return;
        }

        try {
            String filename = extractFilenameFromUrl(fileUrl);
            Path filePath = Paths.get(uploadDir, filename);
            Files.deleteIfExists(filePath);
        } catch (IOException e) {
            // Log but don't throw - deletion failure shouldn't block the operation
            System.err.println("Failed to delete file: " + e.getMessage());
        }
    }

    private String generateFileUrl(String filename) {
        return "/uploads/" + filename;
    }

    private String extractFilenameFromUrl(String fileUrl) {
        return fileUrl.substring(fileUrl.lastIndexOf("/") + 1);
    }

    private boolean isValidImageFile(String filename) {
        String[] allowedExtensions = {"jpg", "jpeg", "png", "gif", "webp"};
        String extension = getFileExtension(filename).toLowerCase();
        for (String allowed : allowedExtensions) {
            if (allowed.equals(extension)) {
                return true;
            }
        }
        return false;
    }

    private String getFileExtension(String filename) {
        int lastDotIndex = filename.lastIndexOf(".");
        if (lastDotIndex == -1) {
            return "";
        }
        return filename.substring(lastDotIndex + 1);
    }
}
