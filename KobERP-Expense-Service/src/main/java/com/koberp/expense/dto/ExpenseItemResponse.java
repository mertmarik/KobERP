package com.koberp.expense.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
public class ExpenseItemResponse {
    private Long id;
    private Long receiptAnalysisId;
    private LocalDate date;
    private String category;
    private String description;
    private BigDecimal amount;
    private BigDecimal kdvAmount;
    private BigDecimal kdvRate;
    private String vendorName;
    private String vendorTaxNo;
    private String receiptNo;
    private String accountingCode;
    private String receiptImageUrl;
    private Integer aiConfidenceScore;
    private Boolean manuallyEdited;
    private LocalDateTime createdAt;
}
