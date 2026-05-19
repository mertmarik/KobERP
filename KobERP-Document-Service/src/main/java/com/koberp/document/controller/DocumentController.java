package com.koberp.document.controller;

import com.koberp.document.dto.ApiResponse;
import com.koberp.document.dto.DocumentResponse;
import com.koberp.document.dto.DocumentUpdateRequest;
import com.koberp.document.service.DocumentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/documents")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Document Management", description = "APIs for managing documents with MinIO storage")
@SecurityRequirement(name = "bearerAuth")
public class DocumentController {

    private final DocumentService documentService;
    private static final String DEFAULT_COMPANY = "default";

    /**
     * Upload a new document
     * POST /api/documents/upload
     */
    @Operation(summary = "Upload a new document", description = "Upload a document file with optional description and category")
    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<DocumentResponse>> uploadDocument(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "description", required = false) String description,
            @RequestParam(value = "category", required = false) String category,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        
        log.info("Uploading document: {}", file.getOriginalFilename());
        
        if (file.isEmpty()) {
            return ResponseEntity
                    .badRequest()
                    .body(ApiResponse.error("Please select a file to upload"));
        }

        DocumentResponse response = documentService.uploadDocument(file, description, category, companyId);
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success("Document uploaded successfully", response));
    }

    /**
     * Get all documents for company
     * GET /api/documents
     */
    @GetMapping
    public ResponseEntity<ApiResponse<List<DocumentResponse>>> getUserDocuments(
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        log.info("Fetching documents for company: {}", companyId);
        List<DocumentResponse> documents = documentService.getAllDocuments(companyId);
        return ResponseEntity.ok(ApiResponse.success(documents));
    }

    /**
     * Get document by ID
     * GET /api/documents/{id}
     */
    @Operation(summary = "Get document by ID", description = "Retrieve document details by ID")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<DocumentResponse>> getDocumentById(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        log.info("Fetching document by id: {}", id);
        DocumentResponse document = documentService.getDocumentById(id, companyId);
        return ResponseEntity.ok(ApiResponse.success(document));
    }

    /**
     * Get presigned URL for document
     * GET /documents/{id}/url
     */
    @Operation(summary = "Get presigned URL", description = "Get a temporary presigned URL to access the document")
    @GetMapping("/{id}/url")
    public ResponseEntity<ApiResponse<String>> getDocumentPresignedUrl(@PathVariable Long id) {
        log.info("Generating presigned URL for document: {}", id);
        String presignedUrl = documentService.getDocumentPresignedUrl(id);
        return ResponseEntity.ok(ApiResponse.success("Presigned URL generated successfully", presignedUrl));
    }

    /**
     * Download document
     * GET /api/documents/{id}/download
     */
    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> downloadDocument(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        log.info("Downloading document: {}", id);
        
        DocumentResponse documentInfo = documentService.getDocumentById(id, companyId);
        Resource resource = documentService.downloadDocument(id);

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(documentInfo.getFileType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, 
                        "attachment; filename=\"" + documentInfo.getFileName() + "\"")
                .body(resource);
    }

    /**
     * Update document metadata
     * PUT /api/documents/{id}
     */
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<DocumentResponse>> updateDocument(
            @PathVariable Long id,
            @RequestBody DocumentUpdateRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        
        log.info("Updating document: {}", id);
        DocumentResponse response = documentService.updateDocument(id, request);
        return ResponseEntity.ok(ApiResponse.success("Document updated successfully", response));
    }

    /**
     * Delete document
     * DELETE /api/documents/{id}
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteDocument(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        log.info("Deleting document: {}", id);
        documentService.deleteDocument(id);
        return ResponseEntity.ok(ApiResponse.success("Document deleted successfully", null));
    }

    /**
     * Search documents by filename
     * GET /api/documents/search?q={query}
     */
    @GetMapping("/search")
    public ResponseEntity<ApiResponse<List<DocumentResponse>>> searchDocuments(
            @RequestParam("q") String query) {
        
        log.info("Searching documents with query: {}", query);
        List<DocumentResponse> documents = documentService.searchDocuments(query);
        return ResponseEntity.ok(ApiResponse.success(documents));
    }

    /**
     * Get documents by category
     * GET /api/documents/category/{category}
     */
    @GetMapping("/category/{category}")
    public ResponseEntity<ApiResponse<List<DocumentResponse>>> getDocumentsByCategory(
            @PathVariable String category) {
        
        log.info("Fetching documents by category: {}", category);
        List<DocumentResponse> documents = documentService.getDocumentsByCategory(category);
        return ResponseEntity.ok(ApiResponse.success(documents));
    }

    /**
     * Get recently updated documents
     * GET /documents/recent
     */
    @Operation(summary = "Get recently updated documents", description = "Get the 5 most recently updated documents for current user")
    @GetMapping("/recent")
    public ResponseEntity<ApiResponse<List<DocumentResponse>>> getRecentlyUpdatedDocuments() {
        log.info("Fetching recently updated documents");
        List<DocumentResponse> documents = documentService.getRecentlyUpdatedDocuments();
        return ResponseEntity.ok(ApiResponse.success(documents));
    }
}
