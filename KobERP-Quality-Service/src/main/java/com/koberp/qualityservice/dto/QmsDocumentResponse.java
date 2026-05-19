package com.koberp.qualityservice.dto;

import com.koberp.qualityservice.entity.enums.DocumentCategory;
import com.koberp.qualityservice.entity.enums.DocumentStatus;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
public class QmsDocumentResponse {

    private Long id;
    private String docNo;
    private String title;
    private String description;
    private DocumentCategory category;
    private String version;
    private DocumentStatus status;
    private String originalFileName;
    private String fileType;
    private Long fileSize;
    private String department;
    private String preparedBy;
    private String reviewedBy;
    private String approvedBy;
    private LocalDate effectiveDate;
    private LocalDate expiryDate;
    private String revisionNote;
    private Integer revisionNumber;
    private String createdBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    // Presigned URL for direct download (populated on-demand)
    private String downloadUrl;
}
