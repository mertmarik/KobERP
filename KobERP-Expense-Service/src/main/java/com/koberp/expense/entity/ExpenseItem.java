package com.koberp.expense.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "expense_items", schema = "expense")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ExpenseItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "expense_report_id", nullable = false)
    private ExpenseReport expenseReport;

    @Column(name = "receipt_analysis_id")
    private Long receiptAnalysisId;

    @Column(name = "date", nullable = false)
    private LocalDate date;

    @Column(name = "category", length = 50, nullable = false)
    private String category;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "amount", precision = 12, scale = 2, nullable = false)
    private BigDecimal amount;

    @Column(name = "kdv_amount", precision = 12, scale = 2)
    private BigDecimal kdvAmount = BigDecimal.ZERO;

    @Column(name = "kdv_rate", precision = 5, scale = 2)
    private BigDecimal kdvRate;

    @Column(name = "vendor_name", length = 255)
    private String vendorName;

    @Column(name = "vendor_tax_no", length = 20)
    private String vendorTaxNo;

    @Column(name = "receipt_no", length = 100)
    private String receiptNo;

    @Column(name = "accounting_code", length = 10)
    private String accountingCode;

    @Column(name = "receipt_image_url", length = 500)
    private String receiptImageUrl;

    @Column(name = "ai_confidence_score")
    private Integer aiConfidenceScore;

    @Column(name = "manually_edited")
    private Boolean manuallyEdited = false;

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
