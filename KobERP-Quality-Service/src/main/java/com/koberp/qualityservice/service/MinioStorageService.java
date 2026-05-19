package com.koberp.qualityservice.service;

import com.koberp.qualityservice.config.MinioProperties;
import com.koberp.qualityservice.exception.FileStorageException;
import io.minio.*;
import io.minio.http.Method;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
@Slf4j
public class MinioStorageService {

    private final MinioClient minioClient;
    private final MinioProperties minioProperties;

    /**
     * Upload a file to MinIO and return the object name.
     */
    public String uploadFile(MultipartFile file, String prefix) {
        String objectName = generateObjectName(prefix, file.getOriginalFilename());
        try (InputStream inputStream = file.getInputStream()) {
            minioClient.putObject(
                    PutObjectArgs.builder()
                            .bucket(minioProperties.getBucketName())
                            .object(objectName)
                            .stream(inputStream, file.getSize(), -1)
                            .contentType(file.getContentType())
                            .build()
            );
            log.info("File uploaded to MinIO: {}", objectName);
            return objectName;
        } catch (Exception e) {
            log.error("MinIO upload error: {}", e.getMessage());
            throw new FileStorageException("Dosya MinIO'ya yüklenemedi: " + e.getMessage(), e);
        }
    }

    /**
     * Download a file from MinIO as an InputStream.
     */
    public InputStream downloadFile(String objectName) {
        try {
            return minioClient.getObject(
                    GetObjectArgs.builder()
                            .bucket(minioProperties.getBucketName())
                            .object(objectName)
                            .build()
            );
        } catch (Exception e) {
            log.error("MinIO download error: {}", e.getMessage());
            throw new FileStorageException("Dosya MinIO'dan indirilemedi: " + e.getMessage(), e);
        }
    }

    /**
     * Delete a file from MinIO.
     */
    public void deleteFile(String objectName) {
        try {
            minioClient.removeObject(
                    RemoveObjectArgs.builder()
                            .bucket(minioProperties.getBucketName())
                            .object(objectName)
                            .build()
            );
            log.info("File deleted from MinIO: {}", objectName);
        } catch (Exception e) {
            log.error("MinIO delete error: {}", e.getMessage());
            throw new FileStorageException("Dosya MinIO'dan silinemedi: " + e.getMessage(), e);
        }
    }

    /**
     * Get a presigned URL for direct download (expires in 1 hour).
     */
    public String getPresignedUrl(String objectName) {
        try {
            return minioClient.getPresignedObjectUrl(
                    GetPresignedObjectUrlArgs.builder()
                            .bucket(minioProperties.getBucketName())
                            .object(objectName)
                            .method(Method.GET)
                            .expiry(1, TimeUnit.HOURS)
                            .build()
            );
        } catch (Exception e) {
            log.error("MinIO presigned URL error: {}", e.getMessage());
            throw new FileStorageException("İndirme bağlantısı oluşturulamadı: " + e.getMessage(), e);
        }
    }

    private String generateObjectName(String prefix, String originalFileName) {
        String uuid = UUID.randomUUID().toString();
        String timestamp = String.valueOf(System.currentTimeMillis());
        String extension = "";
        if (originalFileName != null && originalFileName.contains(".")) {
            extension = originalFileName.substring(originalFileName.lastIndexOf("."));
        }
        return prefix + "/" + timestamp + "_" + uuid + extension;
    }
}
