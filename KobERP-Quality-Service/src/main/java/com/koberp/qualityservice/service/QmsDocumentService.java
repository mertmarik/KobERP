package com.koberp.qualityservice.service;

import com.koberp.qualityservice.config.MinioProperties;
import com.koberp.qualityservice.dto.*;
import com.koberp.qualityservice.entity.QmsDocument;
import com.koberp.qualityservice.entity.enums.DocumentCategory;
import com.koberp.qualityservice.entity.enums.DocumentStatus;
import com.koberp.qualityservice.exception.InvalidStatusTransitionException;
import com.koberp.qualityservice.exception.ResourceNotFoundException;
import com.koberp.qualityservice.repository.QmsDocumentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.time.Year;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class QmsDocumentService {

    private final QmsDocumentRepository documentRepository;
    private final MinioStorageService minioStorageService;
    private final MinioProperties minioProperties;

    @Transactional
    public QmsDocumentResponse uploadDocument(MultipartFile file, QmsDocumentUploadRequest request, String userId, String companyId) {
        String objectName = minioStorageService.uploadFile(file, "qms-documents");

        String docNo = generateDocNo();

        QmsDocument document = QmsDocument.builder()
                .docNo(docNo)
                .companyId(companyId)
                .title(request.getTitle())
                .description(request.getDescription())
                .category(request.getCategory())
                .version("1.0")
                .status(DocumentStatus.TASLAK)
                .minioObjectName(objectName)
                .minioBucketName(minioProperties.getBucketName())
                .originalFileName(file.getOriginalFilename())
                .fileType(file.getContentType())
                .fileSize(file.getSize())
                .department(request.getDepartment())
                .preparedBy(request.getPreparedBy())
                .reviewedBy(request.getReviewedBy())
                .approvedBy(request.getApprovedBy())
                .effectiveDate(request.getEffectiveDate())
                .expiryDate(request.getExpiryDate())
                .revisionNumber(0)
                .createdBy(userId)
                .build();

        document = documentRepository.save(document);
        log.info("QMS Document created: {}", docNo);
        return toResponse(document);
    }

    public List<QmsDocumentResponse> getDocuments(DocumentStatus status, DocumentCategory category,
                                                   String department, String search, String companyId) {
        return documentRepository.findByFiltersAndCompanyId(status, category, department, search, companyId)
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public QmsDocumentResponse getDocument(Long id, String companyId) {
        QmsDocument document = findById(id, companyId);
        QmsDocumentResponse response = toResponse(document);
        if (document.getMinioObjectName() != null) {
            try {
                response.setDownloadUrl(minioStorageService.getPresignedUrl(document.getMinioObjectName()));
            } catch (Exception e) {
                log.warn("Could not generate presigned URL for document {}: {}", id, e.getMessage());
            }
        }
        return response;
    }

    public String getDownloadUrl(Long id, String companyId) {
        QmsDocument document = findById(id, companyId);
        if (document.getMinioObjectName() == null) {
            throw new ResourceNotFoundException("Bu dokümana ait dosya bulunamadı");
        }
        return minioStorageService.getPresignedUrl(document.getMinioObjectName());
    }

    public InputStream downloadDocument(Long id, String companyId) {
        QmsDocument document = findById(id, companyId);
        if (document.getMinioObjectName() == null) {
            throw new ResourceNotFoundException("Bu dokümana ait dosya bulunamadı");
        }
        return minioStorageService.downloadFile(document.getMinioObjectName());
    }

    @Transactional
    public QmsDocumentResponse updateDocument(Long id, QmsDocumentUpdateRequest request, String companyId) {
        QmsDocument document = findById(id, companyId);

        if (request.getTitle() != null) document.setTitle(request.getTitle());
        if (request.getDescription() != null) document.setDescription(request.getDescription());
        if (request.getCategory() != null) document.setCategory(request.getCategory());
        if (request.getDepartment() != null) document.setDepartment(request.getDepartment());
        if (request.getPreparedBy() != null) document.setPreparedBy(request.getPreparedBy());
        if (request.getReviewedBy() != null) document.setReviewedBy(request.getReviewedBy());
        if (request.getApprovedBy() != null) document.setApprovedBy(request.getApprovedBy());
        if (request.getEffectiveDate() != null) document.setEffectiveDate(request.getEffectiveDate());
        if (request.getExpiryDate() != null) document.setExpiryDate(request.getExpiryDate());

        document = documentRepository.save(document);
        return toResponse(document);
    }

    @Transactional
    public QmsDocumentResponse updateStatus(Long id, DocumentStatusUpdateRequest request, String companyId) {
        QmsDocument document = findById(id, companyId);
        DocumentStatus current = document.getStatus();
        DocumentStatus target = request.getStatus();

        validateDocumentStatusTransition(current, target);

        document.setStatus(target);
        if (request.getRevisionNote() != null) document.setRevisionNote(request.getRevisionNote());
        document = documentRepository.save(document);
        log.info("Document {} status changed: {} -> {}", document.getDocNo(), current, target);
        return toResponse(document);
    }

    @Transactional
    public QmsDocumentResponse reviseDocument(Long id, MultipartFile newFile, String revisionNote, String userId, String companyId) {
        QmsDocument current = findById(id, companyId);

        // Mark old document as REVIZE
        current.setStatus(DocumentStatus.REVIZE);
        current.setRevisionNote(revisionNote != null ? revisionNote : "Yeni revizyon oluşturuldu");
        documentRepository.save(current);

        // Parse version and increment
        int currentRevision = current.getRevisionNumber() != null ? current.getRevisionNumber() : 0;
        int newRevision = currentRevision + 1;
        String newVersion = "1." + newRevision;

        // Upload new file
        String objectName = minioStorageService.uploadFile(newFile, "qms-documents");

        // Create new document record
        QmsDocument revised = QmsDocument.builder()
                .docNo(current.getDocNo() + "-R" + newRevision)
                .title(current.getTitle())
                .description(current.getDescription())
                .category(current.getCategory())
                .version(newVersion)
                .status(DocumentStatus.TASLAK)
                .minioObjectName(objectName)
                .minioBucketName(minioProperties.getBucketName())
                .originalFileName(newFile.getOriginalFilename())
                .fileType(newFile.getContentType())
                .fileSize(newFile.getSize())
                .department(current.getDepartment())
                .preparedBy(current.getPreparedBy())
                .reviewedBy(current.getReviewedBy())
                .approvedBy(current.getApprovedBy())
                .effectiveDate(current.getEffectiveDate())
                .expiryDate(current.getExpiryDate())
                .revisionNote(revisionNote)
                .revisionNumber(newRevision)
                .createdBy(userId)
                .companyId(current.getCompanyId())
                .build();

        revised = documentRepository.save(revised);
        log.info("Document revised: {} -> {} (v{})", current.getDocNo(), revised.getDocNo(), newVersion);
        return toResponse(revised);
    }

    @Transactional
    public void deleteDocument(Long id, String companyId) {
        QmsDocument document = findById(id, companyId);
        documentRepository.delete(document);
        log.info("Document soft deleted: {}", document.getDocNo());
    }

    private QmsDocument findById(Long id, String companyId) {
        return documentRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Doküman bulunamadı: ID=" + id));
    }

    private void validateDocumentStatusTransition(DocumentStatus from, DocumentStatus to) {
        boolean valid = switch (from) {
            case TASLAK -> to == DocumentStatus.AKTIF;
            case AKTIF -> to == DocumentStatus.ARSIV || to == DocumentStatus.REVIZE;
            case REVIZE -> to == DocumentStatus.AKTIF;
            case ARSIV -> false;
        };
        if (!valid) {
            throw new InvalidStatusTransitionException(
                    "Geçersiz durum geçişi: " + from + " -> " + to);
        }
    }

    private String generateDocNo() {
        String year = String.valueOf(Year.now().getValue());
        Integer maxSeq = documentRepository.findMaxSequenceForYear(year);
        int nextSeq = (maxSeq == null ? 0 : maxSeq) + 1;
        return String.format("DOC-%s-%04d", year, nextSeq);
    }

    private QmsDocumentResponse toResponse(QmsDocument doc) {
        QmsDocumentResponse r = new QmsDocumentResponse();
        r.setId(doc.getId());
        r.setDocNo(doc.getDocNo());
        r.setTitle(doc.getTitle());
        r.setDescription(doc.getDescription());
        r.setCategory(doc.getCategory());
        r.setVersion(doc.getVersion());
        r.setStatus(doc.getStatus());
        r.setOriginalFileName(doc.getOriginalFileName());
        r.setFileType(doc.getFileType());
        r.setFileSize(doc.getFileSize());
        r.setDepartment(doc.getDepartment());
        r.setPreparedBy(doc.getPreparedBy());
        r.setReviewedBy(doc.getReviewedBy());
        r.setApprovedBy(doc.getApprovedBy());
        r.setEffectiveDate(doc.getEffectiveDate());
        r.setExpiryDate(doc.getExpiryDate());
        r.setRevisionNote(doc.getRevisionNote());
        r.setRevisionNumber(doc.getRevisionNumber());
        r.setCreatedBy(doc.getCreatedBy());
        r.setCreatedAt(doc.getCreatedAt());
        r.setUpdatedAt(doc.getUpdatedAt());
        return r;
    }
}
