package com.koberp.purchasing.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PurchaseOrderItemResponse {
    private Long id;
    private String stockCode;
    private String name;
    private Integer quantity;
    private String unit;
    private BigDecimal unitPrice;
    private BigDecimal total;
}
