package com.koberp.expense.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class ExpenseReportResponse {
    private Long id;
    private String reportNo;
    private String employeeId;
    private String employeeName;
    private String departmentId;
    private String title;
    private String description;
    private BigDecimal totalAmount;
    private BigDecimal totalKdv;
    private String currency;
    private LocalDate periodStart;
    private LocalDate periodEnd;
    private String projectId;
    private String projectName;
    private String status;
    private LocalDateTime submittedAt;
    private LocalDateTime managerApprovedAt;
    private String managerApprovedBy;
    private LocalDateTime financeApprovedAt;
    private String financeApprovedBy;
    private String rejectionReason;
    private String anomalyFlags;
    private List<ExpenseItemResponse> items;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
