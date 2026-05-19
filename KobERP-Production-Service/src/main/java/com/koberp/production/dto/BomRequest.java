package com.koberp.production.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BomRequest {

    private Long productStockItemId;

    @Size(max = 255)
    private String productName;

    @Size(max = 20)
    private String productStockCode;

    @DecimalMin(value = "0.01", message = "Output quantity must be positive")
    private BigDecimal outputQuantity;

    @Size(max = 5000)
    private String description;

    private Boolean isActive;

    @Valid
    @NotEmpty(message = "At least one BOM item is required")
    private List<BomItemRequest> items;

    @Valid
    private List<BomRoutingRequest> routings;
}
