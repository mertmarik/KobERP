package com.koberp.projectservice.dto;

import com.koberp.projectservice.entity.TimesheetEntry;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TimesheetEntryResponse {

    private Long id;
    private Long projectId;
    private String projectTitle;
    private Long milestoneId;
    private String milestoneName;
    private Long employeeId;
    private String employeeName;
    private LocalDate workDate;
    private BigDecimal hoursWorked;
    private String description;
    private BigDecimal hourlyCost;
    private BigDecimal totalCost;
    private TimesheetEntry.TimesheetStatus status;
    private String rejectionReason;
    private String approvedBy;
    private LocalDateTime approvedAt;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
