package com.koberp.expense.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "expense_reports", schema = "expense")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ExpenseReport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "report_no", length = 50, nullable = false, unique = true)
    private String reportNo;

    @Column(name = "employee_id", length = 255, nullable = false)
    private String employeeId;

    @Column(name = "employee_name", length = 200)
    private String employeeName;

    @Column(name = "department_id", length = 100)
    private String departmentId;

    @Column(name = "title", length = 255, nullable = false)
    private String title;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "total_amount", precision = 12, scale = 2)
    private BigDecimal totalAmount = BigDecimal.ZERO;

    @Column(name = "total_kdv", precision = 12, scale = 2)
    private BigDecimal totalKdv = BigDecimal.ZERO;

    @Column(name = "currency", length = 10)
    private String currency = "TL";

    @Column(name = "period_start")
    private LocalDate periodStart;

    @Column(name = "period_end")
    private LocalDate periodEnd;

    @Column(name = "project_id", length = 100)
    private String projectId;

    @Column(name = "project_name", length = 255)
    private String projectName;

    @Column(name = "status", length = 50, nullable = false)
    private String status = "TASLAK";

    @Column(name = "submitted_at")
    private LocalDateTime submittedAt;

    @Column(name = "manager_approved_at")
    private LocalDateTime managerApprovedAt;

    @Column(name = "manager_approved_by", length = 255)
    private String managerApprovedBy;

    @Column(name = "finance_approved_at")
    private LocalDateTime financeApprovedAt;

    @Column(name = "finance_approved_by", length = 255)
    private String financeApprovedBy;

    @Column(name = "rejection_reason", columnDefinition = "TEXT")
    private String rejectionReason;

    @Column(name = "anomaly_flags", columnDefinition = "TEXT")
    private String anomalyFlags;

    @Column(name = "company_id", length = 100, nullable = false)
    private String companyId = "default";

    @OneToMany(mappedBy = "expenseReport", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private List<ExpenseItem> items = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
        if (reportNo == null) {
            reportNo = "EXP-" + System.currentTimeMillis();
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public void recalculateTotals() {
        if (items != null) {
            this.totalAmount = items.stream()
                    .map(ExpenseItem::getAmount)
                    .filter(a -> a != null)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            this.totalKdv = items.stream()
                    .map(ExpenseItem::getKdvAmount)
                    .filter(a -> a != null)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
        }
    }
}
