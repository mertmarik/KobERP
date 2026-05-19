package com.koberp.qualityservice.controller;

import com.koberp.qualityservice.dto.*;
import com.koberp.qualityservice.entity.enums.DocumentCategory;
import com.koberp.qualityservice.entity.enums.DocumentStatus;
import com.koberp.qualityservice.service.QmsDocumentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/qms/documents")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "QMS Doküman Yönetimi", description = "Kalite dokümanları yönetimi (versiyonlama + MinIO)")
@SecurityRequirement(name = "bearerAuth")
public class QmsDocumentController {

    private static final String DEFAULT_COMPANY = "default";

    private final QmsDocumentService documentService;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Yeni doküman yükle")
    public ResponseEntity<QmsDocumentResponse> uploadDocument(
            @RequestPart("file") MultipartFile file,
            @RequestPart("data") @Valid QmsDocumentUploadRequest request,
            @AuthenticationPrincipal Jwt jwt,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        String userId = jwt.getSubject();
        QmsDocumentResponse response = documentService.uploadDocument(file, request, userId, companyId);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    @Operation(summary = "Doküman listesi")
    public ResponseEntity<List<QmsDocumentResponse>> getDocuments(
            @RequestParam(required = false) DocumentStatus status,
            @RequestParam(required = false) DocumentCategory category,
            @RequestParam(required = false) String department,
            @RequestParam(required = false) String search,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(documentService.getDocuments(status, category, department, search, companyId));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Doküman detayı (presigned URL dahil)")
    public ResponseEntity<QmsDocumentResponse> getDocument(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(documentService.getDocument(id, companyId));
    }

    @GetMapping("/{id}/url")
    @Operation(summary = "Doküman indirme URL'i al")
    public ResponseEntity<Map<String, String>> getDownloadUrl(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        String url = documentService.getDownloadUrl(id, companyId);
        return ResponseEntity.ok(Map.of("downloadUrl", url));
    }

    @GetMapping("/{id}/download")
    @Operation(summary = "Dokümanı doğrudan indir")
    public ResponseEntity<byte[]> downloadDocument(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        QmsDocumentResponse doc = documentService.getDocument(id, companyId);
        try (InputStream stream = documentService.downloadDocument(id, companyId)) {
            byte[] bytes = stream.readAllBytes();
            String contentType = doc.getFileType() != null ? doc.getFileType() : "application/octet-stream";
            String filename = doc.getOriginalFileName() != null ? doc.getOriginalFileName() : "document";
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                    .body(bytes);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @PutMapping("/{id}")
    @Operation(summary = "Doküman metadata güncelle")
    public ResponseEntity<QmsDocumentResponse> updateDocument(
            @PathVariable Long id,
            @RequestBody @Valid QmsDocumentUpdateRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(documentService.updateDocument(id, request, companyId));
    }

    @PutMapping("/{id}/status")
    @Operation(summary = "Doküman durumunu değiştir")
    public ResponseEntity<QmsDocumentResponse> updateStatus(
            @PathVariable Long id,
            @RequestBody @Valid DocumentStatusUpdateRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(documentService.updateStatus(id, request, companyId));
    }

    @PostMapping(value = "/{id}/revise", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Doküman revizyonu oluştur")
    public ResponseEntity<QmsDocumentResponse> reviseDocument(
            @PathVariable Long id,
            @RequestPart("file") MultipartFile newFile,
            @RequestPart(value = "revisionNote", required = false) String revisionNote,
            @AuthenticationPrincipal Jwt jwt,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        String userId = jwt.getSubject();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(documentService.reviseDocument(id, newFile, revisionNote, userId, companyId));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Dokümanı sil")
    public ResponseEntity<Void> deleteDocument(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        documentService.deleteDocument(id, companyId);
        return ResponseEntity.noContent().build();
    }
}
