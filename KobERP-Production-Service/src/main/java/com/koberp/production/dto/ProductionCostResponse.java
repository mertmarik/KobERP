package com.koberp.production.dto;

import com.koberp.production.entity.CostType;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductionCostResponse {
    private Long id;
    private Long productionOrderId;
    private String orderNo;
    private CostType costType;
    private String description;
    private BigDecimal amount;
    private String currency;
    private LocalDateTime createdAt;
}
