package com.koberp.expense.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class BudgetLimitResponse {
    private Long id;
    private String targetType;
    private String targetId;
    private String targetName;
    private BigDecimal monthlyLimit;
    private BigDecimal yearlyLimit;
    private BigDecimal currentMonthSpent;
    private BigDecimal currentYearSpent;
    private BigDecimal remainingMonthly;
    private BigDecimal remainingYearly;
    private String currency;
    private Boolean isActive;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
