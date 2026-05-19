package com.koberp.production.dto;

import lombok.*;
import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductionCostSummaryResponse {
    private Long productionOrderId;
    private String orderNo;
    private BigDecimal totalMaterialCost;
    private BigDecimal totalLaborCost;
    private BigDecimal totalOverheadCost;
    private BigDecimal totalCost;
    private BigDecimal unitCost;
    private BigDecimal productionQuantity;
    private String currency;
    private List<ProductionCostResponse> details;
}
