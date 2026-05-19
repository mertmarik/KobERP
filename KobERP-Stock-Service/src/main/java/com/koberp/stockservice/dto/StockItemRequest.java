package com.koberp.stockservice.dto;

import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StockItemRequest {

    @NotBlank(message = "Name is required")
    @Size(max = 255, message = "Name must not exceed 255 characters")
    private String name;

    @NotNull(message = "Quantity is required")
    @DecimalMin(value = "0.0", message = "Quantity must be at least 0")
    private BigDecimal quantity;

    @NotBlank(message = "Unit is required")
    @Size(max = 50, message = "Unit must not exceed 50 characters")
    private String unit;

    @NotNull(message = "Unit price is required")
    @DecimalMin(value = "0.0", inclusive = false, message = "Unit price must be greater than 0")
    private BigDecimal unitPrice;

    @NotBlank(message = "Type is required")
    @Size(max = 100, message = "Type must not exceed 100 characters")
    private String type;

    @Size(max = 20, message = "Product type must not exceed 20 characters")
    private String productType;

    @NotBlank(message = "Supplier is required")
    @Size(max = 255, message = "Supplier must not exceed 255 characters")
    private String supplier;

    @NotNull(message = "Minimum stock level is required")
    @Min(value = 0, message = "Minimum stock level must be at least 0")
    private Integer minStockLevel;

    @NotNull(message = "Maximum stock level is required")
    @Min(value = 0, message = "Maximum stock level must be at least 0")
    private Integer maxStockLevel;

    @Size(max = 100, message = "Barcode must not exceed 100 characters")
    private String barcode;

    private String description;

    @Size(max = 255, message = "Location must not exceed 255 characters")
    private String location;

    private Boolean isActive;
}
