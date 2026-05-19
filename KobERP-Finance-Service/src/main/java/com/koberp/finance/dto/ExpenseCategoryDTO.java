package com.koberp.finance.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ExpenseCategoryDTO {
    private List<CategoryDataDTO> categories;
    private BigDecimal totalPercentage;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CategoryDataDTO {
        private String name;
        private BigDecimal amount;
        private BigDecimal percentage;
        private Long count;
    }
}
