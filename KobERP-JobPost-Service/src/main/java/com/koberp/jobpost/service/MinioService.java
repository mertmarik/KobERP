package com.koberp.jobpost.service;

import com.koberp.jobpost.dto.CVInfoResponse;
import com.koberp.jobpost.dto.CVUploadResponse;
import io.minio.*;
import io.minio.errors.*;
import io.minio.http.Method;
import io.minio.messages.Item;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.InputStreamResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.security.InvalidKeyException;
import java.security.NoSuchAlgorithmException;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
@Slf4j
public class MinioService {

    private final MinioClient minioClient;

    @Value("${minio.bucket-name}")
    private String bucketName;

    /**
     * CV dosyasını MinIO'ya yükler
     */
    public CVUploadResponse uploadCV(MultipartFile file, Integer applicationId) {
        try {
            // Dosya uzantısını al
            String originalFilename = file.getOriginalFilename();
            String extension = "";
            if (originalFilename != null && originalFilename.contains(".")) {
                extension = originalFilename.substring(originalFilename.lastIndexOf("."));
            }

            // Benzersiz dosya adı oluştur: applicationId_UUID.extension
            String fileName = applicationId + "_" + UUID.randomUUID().toString() + extension;

            // Dosyayı MinIO'ya yükle
            minioClient.putObject(
                    PutObjectArgs.builder()
                            .bucket(bucketName)
                            .object(fileName)
                            .stream(file.getInputStream(), file.getSize(), -1)
                            .contentType(file.getContentType())
                            .build()
            );

            log.info("CV başarıyla yüklendi: {}", fileName);

            return new CVUploadResponse(
                    fileName,
                    "CV başarıyla yüklendi",
                    file.getSize(),
                    file.getContentType()
            );

        } catch (Exception e) {
            log.error("CV yükleme hatası: ", e);
            throw new RuntimeException("CV yüklenirken bir hata oluştu: " + e.getMessage());
        }
    }

    /**
     * CV dosyasını MinIO'dan indirir
     */
    public InputStreamResource downloadCV(String fileName) {
        try {
            InputStream stream = minioClient.getObject(
                    GetObjectArgs.builder()
                            .bucket(bucketName)
                            .object(fileName)
                            .build()
            );

            log.info("CV başarıyla indirildi: {}", fileName);
            return new InputStreamResource(stream);

        } catch (Exception e) {
            log.error("CV indirme hatası: ", e);
            throw new RuntimeException("CV indirilirken bir hata oluştu: " + e.getMessage());
        }
    }

    /**
     * CV dosyasını MinIO'dan siler
     */
    public void deleteCV(String fileName) {
        try {
            minioClient.removeObject(
                    RemoveObjectArgs.builder()
                            .bucket(bucketName)
                            .object(fileName)
                            .build()
            );

            log.info("CV başarıyla silindi: {}", fileName);

        } catch (Exception e) {
            log.error("CV silme hatası: ", e);
            throw new RuntimeException("CV silinirken bir hata oluştu: " + e.getMessage());
        }
    }

    /**
     * CV dosyasının adını değiştirir (yeni dosya oluşturur ve eskisini siler)
     */
    public String renameCV(String oldFileName, String newFileName, Integer applicationId) {
        try {
            // Yeni dosya adına applicationId ekle
            String extension = "";
            if (oldFileName.contains(".")) {
                extension = oldFileName.substring(oldFileName.lastIndexOf("."));
            }

            // Yeni dosya adını oluştur
            String finalNewFileName = applicationId + "_" + newFileName + extension;

            // Eski dosyayı kopyala
            minioClient.copyObject(
                    CopyObjectArgs.builder()
                            .bucket(bucketName)
                            .object(finalNewFileName)
                            .source(
                                    CopySource.builder()
                                            .bucket(bucketName)
                                            .object(oldFileName)
                                            .build()
                            )
                            .build()
            );

            // Eski dosyayı sil
            deleteCV(oldFileName);

            log.info("CV adı değiştirildi: {} -> {}", oldFileName, finalNewFileName);
            return finalNewFileName;

        } catch (Exception e) {
            log.error("CV adı değiştirme hatası: ", e);
            throw new RuntimeException("CV adı değiştirilirken bir hata oluştu: " + e.getMessage());
        }
    }

    /**
     * CV dosyası hakkında bilgi getirir
     */
    public CVInfoResponse getCVInfo(String fileName) {
        try {
            StatObjectResponse stat = minioClient.statObject(
                    StatObjectArgs.builder()
                            .bucket(bucketName)
                            .object(fileName)
                            .build()
            );

            ZonedDateTime lastModified = stat.lastModified();
            String formattedDate = lastModified.format(DateTimeFormatter.ISO_LOCAL_DATE_TIME);

            return new CVInfoResponse(
                    fileName,
                    stat.size(),
                    stat.contentType(),
                    formattedDate
            );

        } catch (Exception e) {
            log.error("CV bilgisi getirme hatası: ", e);
            throw new RuntimeException("CV bilgisi getirilirken bir hata oluştu: " + e.getMessage());
        }
    }

    /**
     * CV dosyasının varlığını kontrol eder
     */
    public boolean cvExists(String fileName) {
        try {
            minioClient.statObject(
                    StatObjectArgs.builder()
                            .bucket(bucketName)
                            .object(fileName)
                            .build()
            );
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    /**
     * CV dosyası için geçici URL oluşturur (görüntüleme için)
     */
    public String getPresignedUrl(String fileName) {
        try {
            String url = minioClient.getPresignedObjectUrl(
                    GetPresignedObjectUrlArgs.builder()
                            .method(Method.GET)
                            .bucket(bucketName)
                            .object(fileName)
                            .expiry(7, TimeUnit.DAYS) // 7 gün geçerli
                            .build()
            );

            log.info("CV için geçici URL oluşturuldu: {}", fileName);
            return url;

        } catch (Exception e) {
            log.error("Geçici URL oluşturma hatası: ", e);
            throw new RuntimeException("Geçici URL oluşturulurken bir hata oluştu: " + e.getMessage());
        }
    }

    /**
     * Bir iş ilanına ait tüm CV'leri listeler
     */
    public List<CVInfoResponse> listCVsByJobPostId(Integer jobPostId) {
        List<CVInfoResponse> cvList = new ArrayList<>();
        String prefix = jobPostId + "_";

        try {
            Iterable<Result<Item>> results = minioClient.listObjects(
                    ListObjectsArgs.builder()
                            .bucket(bucketName)
                            .prefix(prefix)
                            .build()
            );

            for (Result<Item> result : results) {
                Item item = result.get();
                String fileName = item.objectName();
                
                ZonedDateTime lastModified = item.lastModified();
                String formattedDate = lastModified.format(DateTimeFormatter.ISO_LOCAL_DATE_TIME);

                CVInfoResponse cvInfo = new CVInfoResponse(
                        fileName,
                        item.size(),
                        item.userMetadata() != null ? item.userMetadata().get("Content-Type") : "application/octet-stream",
                        formattedDate
                );
                cvList.add(cvInfo);
            }

            log.info("İş ilanı {} için {} adet CV bulundu", jobPostId, cvList.size());
            return cvList;

        } catch (Exception e) {
            log.error("CV listesi getirme hatası: ", e);
            throw new RuntimeException("CV listesi getirilirken bir hata oluştu: " + e.getMessage());
        }
    }
}
