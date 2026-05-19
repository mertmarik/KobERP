package com.koberp.stockservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StockCountItemResponse {

    private Long id;
    private Long stockItemId;
    private String stockCode;
    private String name;
    private String unit;
    private BigDecimal expected;
    private BigDecimal counted;
    private BigDecimal diff;
}
