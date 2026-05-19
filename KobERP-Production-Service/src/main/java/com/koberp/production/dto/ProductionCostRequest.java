package com.koberp.production.dto;

import com.koberp.production.entity.CostType;
import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductionCostRequest {

    @NotNull(message = "Production order ID is required")
    private Long productionOrderId;

    @NotNull(message = "Cost type is required")
    private CostType costType;

    @Size(max = 255)
    private String description;

    @NotNull(message = "Amount is required")
    @DecimalMin(value = "0.01", message = "Amount must be positive")
    private BigDecimal amount;

    @Size(max = 10)
    private String currency;
}
