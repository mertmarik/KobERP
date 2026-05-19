package com.koberp.production.dto;

import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BomItemRequest {

    private Long stockItemId;

    @Size(max = 20)
    private String stockCode;

    @Size(max = 255)
    private String itemName;

    @NotNull(message = "Quantity is required")
    @DecimalMin(value = "0.0001", message = "Quantity must be positive")
    private BigDecimal quantity;

    @NotBlank(message = "Unit is required")
    @Size(max = 50)
    private String unit;

    @DecimalMin(value = "0.0", message = "Waste percentage cannot be negative")
    @DecimalMax(value = "100.0", message = "Waste percentage cannot exceed 100%")
    private BigDecimal wastePercentage;
}
