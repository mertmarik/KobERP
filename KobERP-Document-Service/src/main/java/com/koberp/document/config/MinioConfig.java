package com.koberp.document.config;

import io.minio.BucketExistsArgs;
import io.minio.MakeBucketArgs;
import io.minio.MinioClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@RequiredArgsConstructor
@Slf4j
public class MinioConfig {

    private final MinioProperties minioProperties;

    @Bean
    public MinioClient minioClient() {
        try {
            MinioClient minioClient = MinioClient.builder()
                    .endpoint(minioProperties.getUrl())
                    .credentials(minioProperties.getAccessKey(), minioProperties.getSecretKey())
                    .build();

            // Create bucket if it doesn't exist
            if (minioProperties.isAutoCreateBucket()) {
                boolean exists = minioClient.bucketExists(
                        BucketExistsArgs.builder()
                                .bucket(minioProperties.getBucketName())
                                .build()
                );

                if (!exists) {
                    minioClient.makeBucket(
                            MakeBucketArgs.builder()
                                    .bucket(minioProperties.getBucketName())
                                    .build()
                    );
                    log.info("MinIO bucket '{}' created successfully", minioProperties.getBucketName());
                } else {
                    log.info("MinIO bucket '{}' already exists", minioProperties.getBucketName());
                }
            }

            return minioClient;
        } catch (Exception e) {
            log.error("Error initializing MinIO client: {}", e.getMessage());
            throw new RuntimeException("Failed to initialize MinIO client", e);
        }
    }
}
