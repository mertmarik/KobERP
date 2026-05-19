package com.koberp.production.dto;

import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductionOrderRequest {

    @NotNull(message = "BOM ID is required")
    private Long bomId;

    @NotNull(message = "Quantity is required")
    @DecimalMin(value = "0.01", message = "Quantity must be positive")
    private BigDecimal quantity;

    private LocalDate plannedStartDate;
    private LocalDate plannedEndDate;

    @Size(max = 5000)
    private String note;
}
