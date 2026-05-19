package com.koberp.expense.dto;

import lombok.Data;

import java.math.BigDecimal;

@Data
public class ExpenseDashboardResponse {
    private long totalReports;
    private long pendingApproval;
    private long approvedReports;
    private long rejectedReports;
    private long paidReports;
    private BigDecimal totalExpenseAmount;
    private BigDecimal totalKdvAmount;
    private BigDecimal monthlyExpenseAmount;
}
