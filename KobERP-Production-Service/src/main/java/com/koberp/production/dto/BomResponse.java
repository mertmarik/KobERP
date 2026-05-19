package com.koberp.production.dto;

import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BomResponse {
    private Long id;
    private String bomCode;
    private Long productStockItemId;
    private String productName;
    private String productStockCode;
    private BigDecimal outputQuantity;
    private String description;
    private Boolean isActive;
    private List<BomItemResponse> items;
    private List<BomRoutingResponse> routings;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
