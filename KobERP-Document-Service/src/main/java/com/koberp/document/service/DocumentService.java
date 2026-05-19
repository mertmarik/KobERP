package com.koberp.document.service;

import com.koberp.document.config.MinioProperties;
import com.koberp.document.dto.DocumentResponse;
import com.koberp.document.dto.DocumentUpdateRequest;
import com.koberp.document.entity.Document;
import com.koberp.document.exception.FileStorageException;
import com.koberp.document.exception.ResourceNotFoundException;
import com.koberp.document.repository.DocumentRepository;
import com.koberp.document.util.SecurityUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.InputStreamResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class DocumentService {

    private final DocumentRepository documentRepository;
    private final MinioService minioService;
    private final MinioProperties minioProperties;

    /**
     * Upload a new document
     */
    @Transactional
    public DocumentResponse uploadDocument(MultipartFile file, String description, String category, String companyId) {
        try {
            String userId = SecurityUtils.getCurrentUserId();
            
            if (userId == null) {
                throw new FileStorageException("User not authenticated");
            }

            // Upload file to MinIO
            String objectName = minioService.uploadFile(file, userId);

            // Save document metadata to database
            Document document = Document.builder()
                    .name(file.getOriginalFilename()) // Document name
                    .originalName(file.getOriginalFilename()) // Original name
                    .fileName(file.getOriginalFilename())
                    .originalFileName(file.getOriginalFilename())
                    .filePath(objectName) // MinIO object path
                    .fileType(file.getContentType())
                    .fileSize(file.getSize())
                    .minioObjectName(objectName)
                    .minioBucketName(getBucketName())
                    .uploadedBy(userId)
                    .description(description)
                    .category(category)
                    .companyId(companyId)
                    .isActive(true)
                    .build();

            Document savedDocument = documentRepository.save(document);
            log.info("Document uploaded successfully: {}", savedDocument.getId());

            return mapToResponse(savedDocument);
        } catch (Exception e) {
            log.error("Error uploading document: {}", e.getMessage());
            throw new FileStorageException("Failed to upload document", e);
        }
    }

    /**
     * Get all documents for current user
     */
    public List<DocumentResponse> getUserDocuments() {
        String userId = SecurityUtils.getCurrentUserId();
        
        if (userId == null) {
            throw new FileStorageException("User not authenticated");
        }

        List<Document> documents = documentRepository.findByUploadedByAndIsActiveTrue(userId);
        return documents.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Get all active documents for company
     */
    public List<DocumentResponse> getAllDocuments(String companyId) {
        List<Document> documents = documentRepository.findByIsActiveTrueAndCompanyId(companyId);
        return documents.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Get document by ID
     */
    public DocumentResponse getDocumentById(Long id, String companyId) {
        Document document = documentRepository.findByIdAndIsActiveTrueAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Document not found with id: " + id));
        return mapToResponse(document);
    }

    /**
     * Get presigned URL for document
     */
    public String getDocumentPresignedUrl(Long id) {
        try {
            Document document = documentRepository.findByIdAndIsActiveTrue(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Document not found with id: " + id));

            // Check if user owns the document
            String userId = SecurityUtils.getCurrentUserId();
            if (!document.getUploadedBy().equals(userId)) {
                throw new ResourceNotFoundException("Document not found or access denied");
            }

            // Generate presigned URL from MinIO
            String presignedUrl = minioService.getFileUrl(document.getMinioObjectName());
            log.info("Presigned URL generated for document: {}", id);
            return presignedUrl;
        } catch (ResourceNotFoundException e) {
            throw e;
        } catch (Exception e) {
            log.error("Error generating presigned URL: {}", e.getMessage());
            throw new FileStorageException("Failed to generate presigned URL", e);
        }
    }

    /**
     * Download document
     */
    public Resource downloadDocument(Long id) {
        try {
            Document document = documentRepository.findByIdAndIsActiveTrue(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Document not found with id: " + id));

            // Check if user owns the document
            String userId = SecurityUtils.getCurrentUserId();
            if (!document.getUploadedBy().equals(userId)) {
                throw new ResourceNotFoundException("Document not found or access denied");
            }

            InputStream inputStream = minioService.downloadFile(document.getMinioObjectName());
            return new InputStreamResource(inputStream);
        } catch (ResourceNotFoundException e) {
            throw e;
        } catch (Exception e) {
            log.error("Error downloading document: {}", e.getMessage());
            throw new FileStorageException("Failed to download document", e);
        }
    }

    /**
     * Update document metadata
     */
    @Transactional
    public DocumentResponse updateDocument(Long id, DocumentUpdateRequest request) {
        Document document = documentRepository.findByIdAndIsActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document not found with id: " + id));

        // Check if user owns the document
        String userId = SecurityUtils.getCurrentUserId();
        if (!document.getUploadedBy().equals(userId)) {
            throw new ResourceNotFoundException("Document not found or access denied");
        }

        // Update fields
        if (request.getName() != null && !request.getName().isEmpty()) {
            document.setName(request.getName());
        }
        if (request.getFileName() != null && !request.getFileName().isEmpty()) {
            document.setFileName(request.getFileName());
        }
        if (request.getDescription() != null) {
            document.setDescription(request.getDescription());
        }
        if (request.getCategory() != null) {
            document.setCategory(request.getCategory());
        }

        Document updatedDocument = documentRepository.save(document);
        log.info("Document updated successfully: {}", updatedDocument.getId());

        return mapToResponse(updatedDocument);
    }

    /**
     * Delete document (soft delete)
     */
    @Transactional
    public void deleteDocument(Long id) {
        Document document = documentRepository.findByIdAndIsActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document not found with id: " + id));

        // Check if user owns the document
        String userId = SecurityUtils.getCurrentUserId();
        if (!document.getUploadedBy().equals(userId)) {
            throw new ResourceNotFoundException("Document not found or access denied");
        }

        // Soft delete
        document.setIsActive(false);
        documentRepository.save(document);

        // Delete from MinIO
        try {
            minioService.deleteFile(document.getMinioObjectName());
            log.info("Document deleted successfully: {}", id);
        } catch (Exception e) {
            log.error("Error deleting file from MinIO: {}", e.getMessage());
            // Continue with soft delete even if MinIO deletion fails
        }
    }

    /**
     * Search documents by filename
     */
    public List<DocumentResponse> searchDocuments(String query) {
        String userId = SecurityUtils.getCurrentUserId();
        
        List<Document> documents = documentRepository.findByFileNameContainingIgnoreCaseAndIsActiveTrue(query);
        
        // Filter by user
        return documents.stream()
                .filter(doc -> doc.getUploadedBy().equals(userId))
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Get documents by category
     */
    public List<DocumentResponse> getDocumentsByCategory(String category) {
        String userId = SecurityUtils.getCurrentUserId();
        
        List<Document> documents = documentRepository.findByCategoryAndIsActiveTrue(category);
        
        // Filter by user
        return documents.stream()
                .filter(doc -> doc.getUploadedBy().equals(userId))
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Get recently updated documents (last 5)
     */
    public List<DocumentResponse> getRecentlyUpdatedDocuments() {
        String userId = SecurityUtils.getCurrentUserId();
        
        if (userId == null) {
            throw new FileStorageException("User not authenticated");
        }

        List<Document> documents = documentRepository.findTop5ByUploadedByAndIsActiveTrueOrderByUpdatedAtDesc(userId);
        return documents.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Map Document entity to DocumentResponse DTO
     */
    private DocumentResponse mapToResponse(Document document) {
        String downloadUrl = null;
        try {
            downloadUrl = minioService.getFileUrl(document.getMinioObjectName());
        } catch (Exception e) {
            log.warn("Could not generate download URL for document: {}", document.getId());
        }

        return DocumentResponse.builder()
                .id(document.getId())
                .name(document.getName())
                .fileName(document.getFileName())
                .originalFileName(document.getOriginalFileName())
                .fileType(document.getFileType())
                .fileSize(document.getFileSize())
                .uploadedBy(document.getUploadedBy())
                .description(document.getDescription())
                .category(document.getCategory())
                .uploadedAt(document.getUploadedAt())
                .updatedAt(document.getUpdatedAt())
                .downloadUrl(downloadUrl)
                .build();
    }

    private String getBucketName() {
        return minioProperties.getBucketName();
    }
}
