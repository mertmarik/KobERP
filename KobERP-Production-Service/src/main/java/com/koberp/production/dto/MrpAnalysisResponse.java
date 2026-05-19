package com.koberp.production.dto;

import lombok.*;
import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MrpAnalysisResponse {
    private Long productionOrderId;
    private String orderNo;
    private String productName;
    private BigDecimal productionQuantity;
    private List<MaterialRequirement> materials;
    private boolean allMaterialsAvailable;
    private List<String> createdPurchaseRequestNos;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MaterialRequirement {
        private Long stockItemId;
        private String stockCode;
        private String itemName;
        private String unit;
        private BigDecimal requiredQuantity;
        private BigDecimal availableQuantity;
        private BigDecimal shortfall;
        private boolean sufficient;
    }
}
