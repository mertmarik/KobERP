package com.koberp.finance.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class IncomeExpenseChartDTO {
    private List<MonthlyDataDTO> data;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MonthlyDataDTO {
        private String month;
        private BigDecimal income;
        private BigDecimal expenses;
    }
}
