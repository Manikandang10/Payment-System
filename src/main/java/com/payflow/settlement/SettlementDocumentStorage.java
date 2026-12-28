package com.payflow.settlement;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class SettlementDocumentStorage {
    private static final long MAX_FILE_SIZE = 10 * 1024 * 1024;
    private final Path storageDirectory;

    public SettlementDocumentStorage(@Value("${payflow.documents.storage-path:./data/claim-documents}") String storagePath) {
        this.storageDirectory = Path.of(storagePath).toAbsolutePath().normalize();
    }

    public StoredFile store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Upload a supporting document before submitting the claim.");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException("Documents must be 10 MB or smaller.");
        }

        String originalName = file.getOriginalFilename() == null ? "" : file.getOriginalFilename();
        String fileName = originalName.replace('\\', '/');
        fileName = fileName.substring(fileName.lastIndexOf('/') + 1).replaceAll("[\\p{Cntrl}]", "").trim();
        if (fileName.isBlank() || fileName.length() > 255) {
            throw new IllegalArgumentException("Choose a document with a valid file name (up to 255 characters).");
        }

        try {
            byte[] content = file.getBytes();
            FileType type = detectFileType(content);
            int extensionSeparator = fileName.lastIndexOf('.');
            String baseName = extensionSeparator > 0 ? fileName.substring(0, extensionSeparator) : fileName;
            fileName = baseName + "." + type.extension();
            if (fileName.length() > 255) {
                throw new IllegalArgumentException("Choose a document with a valid file name (up to 255 characters).");
            }
            Files.createDirectories(storageDirectory);
            String storageName = UUID.randomUUID() + "." + type.extension();
            Files.write(resolve(storageName), content, StandardOpenOption.CREATE_NEW, StandardOpenOption.WRITE);
            return new StoredFile(fileName, storageName, type.contentType(), content.length);
        } catch (IOException exception) {
            throw new UncheckedIOException("Unable to store the uploaded document.", exception);
        }
    }

    public byte[] read(String storageName) {
        try {
            return Files.readAllBytes(resolve(storageName));
        } catch (IOException exception) {
            throw new UncheckedIOException("Unable to read the stored document.", exception);
        }
    }

    public void delete(String storageName) {
        try {
            Files.deleteIfExists(resolve(storageName));
        } catch (IOException ignored) {
            // An orphaned file is safer than failing the user's claim submission.
        }
    }

    private Path resolve(String storageName) {
        Path path = storageDirectory.resolve(storageName).normalize();
        if (!path.startsWith(storageDirectory)) {
            throw new IllegalArgumentException("Invalid document storage key.");
        }
        return path;
    }

    private FileType detectFileType(byte[] content) {
        if (startsWith(content, new byte[]{(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A})) {
            return new FileType("png", "image/png");
        }
        if (content.length >= 3 && (content[0] & 0xFF) == 0xFF
                && (content[1] & 0xFF) == 0xD8 && (content[2] & 0xFF) == 0xFF) {
            return new FileType("jpg", "image/jpeg");
        }
        if (containsPdfHeader(content)) {
            return new FileType("pdf", "application/pdf");
        }
        throw new IllegalArgumentException("Unsupported Media File. Upload a PDF, JPG, or PNG document.");
    }

    private boolean containsPdfHeader(byte[] content) {
        byte[] signature = new byte[]{'%', 'P', 'D', 'F', '-'};
        int lastStart = Math.min(content.length - signature.length, 1024);
        for (int offset = 0; offset <= lastStart; offset++) {
            boolean matches = true;
            for (int index = 0; index < signature.length; index++) {
                if (content[offset + index] != signature[index]) {
                    matches = false;
                    break;
                }
            }
            if (matches) return true;
        }
        return false;
    }

    private boolean startsWith(byte[] content, byte[] signature) {
        if (content.length < signature.length) return false;
        for (int index = 0; index < signature.length; index++) {
            if (content[index] != signature[index]) return false;
        }
        return true;
    }

    public record StoredFile(String fileName, String storageName, String contentType, long size) {}
    private record FileType(String extension, String contentType) {}
}

