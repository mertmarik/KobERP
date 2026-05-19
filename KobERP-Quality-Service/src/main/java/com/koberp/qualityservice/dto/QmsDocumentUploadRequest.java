package com.koberp.qualityservice.dto;

import com.koberp.qualityservice.entity.enums.DocumentCategory;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDate;

@Data
public class QmsDocumentUploadRequest {

    @NotBlank(message = "Doküman başlığı zorunludur")
    @Size(max = 200, message = "Başlık en fazla 200 karakter olabilir")
    private String title;

    private String description;

    @NotNull(message = "Kategori zorunludur")
    private DocumentCategory category;

    @NotBlank(message = "Departman zorunludur")
    @Size(max = 100, message = "Departman en fazla 100 karakter olabilir")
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
