package com.koberp.purchasing.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PurchaseRequestItemResponse {
    private Long id;
    private String stockCode;
    private String name;
    private Integer quantity;
    private String unit;
}
