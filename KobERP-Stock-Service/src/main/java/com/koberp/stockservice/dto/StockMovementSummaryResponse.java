package com.koberp.stockservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StockMovementSummaryResponse {

    private long totalMovements;
    private long totalInbound;
    private long totalOutbound;
    private long totalCountAdjustments;
}
