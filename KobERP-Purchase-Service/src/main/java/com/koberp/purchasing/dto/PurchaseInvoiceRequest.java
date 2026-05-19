package com.koberp.purchasing.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PurchaseInvoiceRequest {

    @NotBlank(message = "Invoice number is required")
    private String invoiceNo;

    private String poNo;

    private Long supplierId;
    private String supplierName;

    private LocalDate date;

    @NotNull(message = "Invoice amount is required")
    @Positive(message = "Invoice amount must be positive")
    private BigDecimal invoiceAmount;
}
