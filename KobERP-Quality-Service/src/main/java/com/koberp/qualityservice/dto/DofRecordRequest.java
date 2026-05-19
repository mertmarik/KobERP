package com.koberp.qualityservice.dto;

import com.koberp.qualityservice.entity.enums.DofSeverity;
import com.koberp.qualityservice.entity.enums.DofSourceType;
import com.koberp.qualityservice.entity.enums.DofType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
public class DofRecordRequest {

    @NotBlank(message = "DÖF başlığı zorunludur")
    @Size(max = 200, message = "Başlık en fazla 200 karakter olabilir")
    private String title;

    @NotBlank(message = "DÖF açıklaması zorunludur")
    private String description;

    @NotNull(message = "DÖF tipi zorunludur")
    private DofType dofType;

    @NotNull(message = "Kaynak tipi zorunludur")
    private DofSourceType sourceType;

    @NotNull(message = "Şiddet seviyesi zorunludur")
    private DofSeverity severity;

    @NotBlank(message = "Departman zorunludur")
    @Size(max = 100)
    private String department;

    @Size(max = 100)
    private String detectedBy;

    private LocalDateTime detectedAt;

    private LocalDate targetDate;
}
