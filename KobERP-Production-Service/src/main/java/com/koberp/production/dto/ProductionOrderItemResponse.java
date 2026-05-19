package com.koberp.production.dto;

import lombok.*;
import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductionOrderItemResponse {
    private Long id;
    private Long stockItemId;
    private String stockCode;
    private String itemName;
    private BigDecimal requiredQuantity;
    private String unit;
}
