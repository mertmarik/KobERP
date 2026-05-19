package com.koberp.stockservice.dto;

import com.koberp.stockservice.entity.MovementType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StockMovementResponse {

    private Long id;
    private Long stockItemId;
    private String stockCode;
    private String productName;
    private MovementType movementType;
    private BigDecimal quantity;
    private String unit;
    private String operator;
    private String documentNo;
    private String description;
    private LocalDateTime movementDate;
    private BigDecimal newStockQuantity;
}
