package com.koberp.production.dto;

import com.koberp.production.entity.ProductionOrderStatus;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductionOrderResponse {
    private Long id;
    private String orderNo;
    private Long bomId;
    private String bomCode;
    private Long productStockItemId;
    private String productName;
    private BigDecimal quantity;
    private ProductionOrderStatus status;
    private LocalDate plannedStartDate;
    private LocalDate plannedEndDate;
    private LocalDate actualStartDate;
    private LocalDate actualEndDate;
    private String requestedBy;
    private String note;
    private String purchaseRequestNo;
    private List<ProductionOrderItemResponse> items;
    private List<String> capacityWarnings;
    private List<MaterialShortage> materialShortages;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MaterialShortage {
        private String itemName;
        private String stockCode;
        private BigDecimal required;
        private BigDecimal available;
        private BigDecimal shortfall;
    }
}
