package com.koberp.qualityservice.dto;

import com.koberp.qualityservice.entity.enums.TaskStatus;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
public class DofTaskResponse {

    private Long id;
    private Long dofRecordId;
    private String title;
    private String description;
    private String assignedTo;
    private String assignedBy;
    private TaskStatus status;
    private LocalDate dueDate;
    private LocalDate completedDate;
    private String notes;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
