package com.koberp.stockservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StockCountCompleteRequest {

    private boolean applyDifferencesToStock;
    private boolean createAdjustmentMovements;
}
