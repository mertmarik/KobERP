package com.koberp.stockservice.dto;

import com.koberp.stockservice.entity.CountStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StockCountCompleteResponse {

    private Long id;
    private CountStatus status;
    private LocalDate endDate;
    private Integer diffCount;
    private Integer adjustmentMovementCount;
}
