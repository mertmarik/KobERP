package com.koberp.expense.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AnomalyFlag {
    private String severity;  // WARNING, CRITICAL
    private String category;
    private String description;
    private BigDecimal amount;
    private BigDecimal threshold;
}
