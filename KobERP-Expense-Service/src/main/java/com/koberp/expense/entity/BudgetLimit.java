package com.koberp.expense.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "budget_limits", schema = "expense")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class BudgetLimit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "target_type", length = 50, nullable = false)
    private String targetType; // DEPARTMENT, EMPLOYEE, PROJECT

    @Column(name = "target_id", length = 255, nullable = false)
    private String targetId;

    @Column(name = "target_name", length = 255)
    private String targetName;

    @Column(name = "monthly_limit", precision = 12, scale = 2, nullable = false)
    private BigDecimal monthlyLimit;

    @Column(name = "yearly_limit", precision = 15, scale = 2)
    private BigDecimal yearlyLimit;

    @Column(name = "current_month_spent", precision = 12, scale = 2)
    private BigDecimal currentMonthSpent = BigDecimal.ZERO;

    @Column(name = "current_year_spent", precision = 15, scale = 2)
    private BigDecimal currentYearSpent = BigDecimal.ZERO;

    @Column(name = "currency", length = 10)
    private String currency = "TL";

    @Column(name = "is_active")
    private Boolean isActive = true;

    @Column(name = "company_id", length = 100, nullable = false)
    private String companyId = "default";

    @Column(name = "created_by", length = 255)
    private String createdBy;

    @Column(name = "updated_by", length = 255)
    private String updatedBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
