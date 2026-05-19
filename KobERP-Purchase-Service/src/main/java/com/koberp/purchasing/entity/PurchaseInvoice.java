package com.koberp.purchasing.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "purchase_invoices", schema = "purchase")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class PurchaseInvoice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "invoice_no", length = 50, nullable = false, unique = true)
    private String invoiceNo;

    @Column(name = "po_no", length = 50)
    private String poNo;

    @Column(name = "supplier_id")
    private Long supplierId;

    @Column(name = "supplier_name", length = 200)
    private String supplierName;

    @Column(name = "invoice_date", nullable = false)
    private LocalDate invoiceDate;

    @Column(name = "invoice_amount", precision = 15, scale = 2, nullable = false)
    private BigDecimal invoiceAmount = BigDecimal.ZERO;

    @Column(name = "po_amount", precision = 15, scale = 2)
    private BigDecimal poAmount = BigDecimal.ZERO;

    @Column(name = "diff", precision = 15, scale = 2)
    private BigDecimal diff = BigDecimal.ZERO;

    @Column(name = "status", length = 50, nullable = false)
    private String status = "Bekliyor";

    @Column(name = "company_id", length = 100, nullable = false)
    private String companyId = "default";

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        if (invoiceDate == null) {
            invoiceDate = LocalDate.now();
        }
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
