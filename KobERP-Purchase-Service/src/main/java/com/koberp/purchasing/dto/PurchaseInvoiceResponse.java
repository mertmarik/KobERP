package com.koberp.purchasing.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PurchaseInvoiceResponse {
    private Long id;
    private String invoiceNo;
    private String poNo;
    private String supplierName;
    private LocalDate date;
    private BigDecimal invoiceAmount;
    private BigDecimal poAmount;
    private BigDecimal diff;
    private String status;
}
