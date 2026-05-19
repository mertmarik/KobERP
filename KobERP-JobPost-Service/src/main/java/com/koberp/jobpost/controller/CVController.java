package com.koberp.jobpost.controller;

import com.koberp.jobpost.dto.CVInfoResponse;
import com.koberp.jobpost.dto.CVRenameRequest;
import com.koberp.jobpost.service.JobApplicationService; // DEĞİŞİKLİK: JobApplicationService eklendi
import com.koberp.jobpost.service.MinioService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;


import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/cv")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Tag(name = "CV Yönetimi", description = "CV yükleme, indirme ve yönetme işlemleri")
@SecurityRequirement(name = "bearerAuth")
public class CVController {

    // MinioService yerine (veya yanına) JobApplicationService enjekte ediyoruz
    private final JobApplicationService jobApplicationService; 
    private final MinioService minioService; // Listeleme ve Info için kalabilir

    // Upload endpoint'i zaten JobApplicationService.createApplication içinde halledildiği için
    // buradaki upload'u kaldırabilirsin veya legacy destek için tutabilirsin.
    // Ancak createApplication kullanıyorsan buna gerek yok.

    @Operation(summary = "CV İndir")
    @GetMapping("/download/{jobPostId}/{fileName}")
    public ResponseEntity<InputStreamResource> downloadCV(
            @PathVariable Integer jobPostId,
            @PathVariable String fileName
    ) {
        // JobApplicationService üzerinden çağırıyoruz
        InputStreamResource resource = jobApplicationService.downloadCV(fileName);

        String contentType = "application/octet-stream";
        if (fileName.endsWith(".pdf")) contentType = "application/pdf";
        else if (fileName.endsWith(".doc") || fileName.endsWith(".docx")) contentType = "application/msword";

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + fileName + "\"")
                .body(resource);
    }

    @Operation(summary = "CV Adını Değiştir")
    @PutMapping("/rename/{jobPostId}/{oldFileName}")
    public ResponseEntity<Map<String, String>> renameCV(
            @PathVariable Integer jobPostId,
            @PathVariable String oldFileName,
            @RequestBody CVRenameRequest request
    ) {
        // ARTIK SERVICE ÜZERİNDEN ÇAĞIRIYORUZ (DB Güncellensin diye)
        String newFileName = jobApplicationService.renameCV(
                oldFileName,
                request.getNewFileName()
        );

        Map<String, String> response = new HashMap<>();
        response.put("oldFileName", oldFileName);
        response.put("newFileName", newFileName);
        response.put("message", "CV adı başarıyla değiştirildi");

        return ResponseEntity.ok(response);
    }

    @Operation(summary = "CV Sil")
    @DeleteMapping("/{jobPostId}/{fileName}")
    public ResponseEntity<Map<String, String>> deleteCV(
            @PathVariable Integer jobPostId,
            @PathVariable String fileName
    ) {
        // ARTIK SERVICE ÜZERİNDEN ÇAĞIRIYORUZ (DB Güncellensin diye)
        jobApplicationService.deleteCV(fileName);

        Map<String, String> response = new HashMap<>();
        response.put("message", "CV başarıyla silindi");

        return ResponseEntity.ok(response);
    }

    // Listeleme ve Info metodları MinioService üzerinden devam edebilir
    // çünkü bunlar veritabanını değiştiren işlemler değil.
    @GetMapping("/info/{jobPostId}/{fileName}")
    public ResponseEntity<CVInfoResponse> getCVInfo(@PathVariable Integer jobPostId, @PathVariable String fileName) {
        return ResponseEntity.ok(minioService.getCVInfo(fileName));
    }

    @Operation(summary = "CV için Presigned URL Al")
    @GetMapping("/presigned-url/{jobPostId}/{fileName}")
    public ResponseEntity<Map<String, String>> getPresignedUrl(
            @PathVariable Integer jobPostId,
            @PathVariable String fileName
    ) {
        String presignedUrl = minioService.getPresignedUrl(fileName);

        Map<String, String> response = new HashMap<>();
        response.put("fileName", fileName);
        response.put("presignedUrl", presignedUrl);
        response.put("message", "Presigned URL başarıyla oluşturuldu");

        return ResponseEntity.ok(response);
    }
}