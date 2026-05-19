package com.koberp.projectservice.dto;

import com.koberp.projectservice.entity.Milestone;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MilestoneResponse {

    private Long id;
    private Long projectId;
    private String name;
    private String description;
    private Integer sortOrder;
    private LocalDate startDate;
    private LocalDate endDate;
    private Milestone.MilestoneStatus status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
