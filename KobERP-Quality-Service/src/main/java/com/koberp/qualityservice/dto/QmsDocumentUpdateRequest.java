package com.koberp.qualityservice.dto;

import com.koberp.qualityservice.entity.enums.DocumentCategory;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDate;

@Data
public class QmsDocumentUpdateRequest {

    @Size(max = 200, message = "Başlık en fazla 200 karakter olabilir")
    private String title;

    private String description;

    private DocumentCategory category;

    @Size(max = 100)
    private String department;

    @Size(max = 100)
    private String preparedBy;

    @Size(max = 100)
    private String reviewedBy;

    @Size(max = 100)
    private String approvedBy;

    private LocalDate effectiveDate;

    private LocalDate expiryDate;
}
