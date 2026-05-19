package com.koberp.projectservice.dto;

import lombok.*;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EmployeeTimesheetSummaryResponse {

    private Long employeeId;
    private String employeeName;
    private BigDecimal totalApprovedHours;
    private Long totalProjectsWorked;
    private Long approvedEntries;
    private Long totalReviewedEntries;
    private Double approvalRate;
}
