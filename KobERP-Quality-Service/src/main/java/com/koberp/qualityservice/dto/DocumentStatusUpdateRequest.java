package com.koberp.qualityservice.dto;

import com.koberp.qualityservice.entity.enums.DocumentStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class DocumentStatusUpdateRequest {

    @NotNull(message = "Durum zorunludur")
    private DocumentStatus status;

    private String revisionNote;
}
