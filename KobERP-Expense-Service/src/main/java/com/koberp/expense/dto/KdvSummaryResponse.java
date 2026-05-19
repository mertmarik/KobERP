package com.koberp.expense.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
public class KdvSummaryResponse {
    private List<KdvRateGroup> groups;
    private BigDecimal totalKdv;

    @Data
    public static class KdvRateGroup {
        private BigDecimal kdvRate;
        private BigDecimal totalKdvAmount;
        private long itemCount;
    }
}
