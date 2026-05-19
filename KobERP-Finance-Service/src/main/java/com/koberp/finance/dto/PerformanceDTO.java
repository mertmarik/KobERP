package com.koberp.finance.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PerformanceDTO {
    private BigDecimal growthRate;
    private String profitStatus; // "Positive" or "Negative"
    private String growthStatus; // "Positive Growth" or "Negative Growth"
}
