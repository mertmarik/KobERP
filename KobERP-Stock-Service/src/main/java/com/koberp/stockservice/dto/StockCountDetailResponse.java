package com.koberp.stockservice.dto;

import com.koberp.stockservice.entity.CountStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StockCountDetailResponse {

    private Long id;
    private String countNo;
    private String warehouse;
    private LocalDate startDate;
    private LocalDate endDate;
    private String operator;
    private CountStatus status;
    private Integer totalItems;
    private Integer diffCount;
    private List<StockCountItemResponse> items;
}
