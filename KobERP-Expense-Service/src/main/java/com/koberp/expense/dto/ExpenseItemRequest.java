package com.koberp.expense.dto;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class ExpenseItemRequest {

    private Long receiptAnalysisId;

    @NotNull(message = "Tarih zorunludur")
    private LocalDate date;

    @NotBlank(message = "Kategori zorunludur")
    private String category;

    private String description;

    @NotNull(message = "Tutar zorunludur")
    @Positive(message = "Tutar sıfırdan büyük olmalıdır")
    private BigDecimal amount;

    private BigDecimal kdvAmount;
    private BigDecimal kdvRate;
    private String vendorName;
    private String vendorTaxNo;
    private String receiptNo;
    private String accountingCode;
    private String receiptImageUrl;
    private Integer aiConfidenceScore;
    private Boolean manuallyEdited = false;
}
