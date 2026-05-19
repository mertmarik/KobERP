package com.koberp.purchasing.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PurchaseOrderResponse {
    private Long id;
    private String poNo;
    private Long supplierId;
    private String supplierName;
    private String supplierCode;
    private LocalDate orderDate;
    private LocalDate expectedDelivery;
    private BigDecimal totalAmount;
    private String currency;
    private String status;
    private String note;
    private String sourceReqNo;
    private List<PurchaseOrderItemResponse> items;
}
