package com.koberp.purchasing.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PurchaseOrderRequest {

    @NotBlank(message = "PO number is required")
    private String poNo;

    @NotNull(message = "Supplier ID is required")
    private Long supplierId;

    private String supplierName;
    private String supplierCode;

    private LocalDate orderDate;
    private LocalDate expectedDelivery;
    private String currency;
    private String status;
    private String note;
    private BigDecimal totalAmount;
    private String sourceReqNo;

    @Valid
    private List<PurchaseOrderItemRequest> items;
}
