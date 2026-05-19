package com.koberp.qualityservice.dto;

import com.koberp.qualityservice.entity.enums.DofSeverity;
import com.koberp.qualityservice.entity.enums.DofSourceType;
import com.koberp.qualityservice.entity.enums.DofStatus;
import com.koberp.qualityservice.entity.enums.DofType;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class DofRecordResponse {

    private Long id;
    private String dofNo;
    private String title;
    private String description;
    private DofType dofType;
    private DofSourceType sourceType;
    private DofSeverity severity;
    private DofStatus status;
    private String detectedBy;
    private LocalDateTime detectedAt;
    private String department;
    private String reportedBy;
    private String rootCauseAnalysis;
    private String correctiveAction;
    private String preventiveAction;
    private String closureReport;
    private LocalDate targetDate;
    private LocalDate closedDate;
    private String closedBy;
    private String createdBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private List<DofTaskResponse> tasks;
}
