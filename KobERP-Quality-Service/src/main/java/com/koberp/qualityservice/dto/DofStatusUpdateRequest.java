package com.koberp.qualityservice.dto;

import com.koberp.qualityservice.entity.enums.DofStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class DofStatusUpdateRequest {

    @NotNull(message = "Durum zorunludur")
    private DofStatus status;

    private String rootCauseAnalysis;
    private String correctiveAction;
    private String preventiveAction;
    private String closureReport;
}
