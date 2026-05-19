package com.koberp.production.dto;

import lombok.*;
import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BomItemResponse {
    private Long id;
    private Long stockItemId;
    private String stockCode;
    private String itemName;
    private BigDecimal quantity;
    private String unit;
    private BigDecimal wastePercentage;
    private BigDecimal effectiveQuantity;
}
