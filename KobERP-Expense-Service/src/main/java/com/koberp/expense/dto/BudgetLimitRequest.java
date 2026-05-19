package com.koberp.expense.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class BudgetLimitRequest {

    @NotBlank(message = "Hedef tipi zorunludur (DEPARTMENT, EMPLOYEE, PROJECT)")
    private String targetType;

    @NotBlank(message = "Hedef ID zorunludur")
    private String targetId;

    private String targetName;

    @NotNull(message = "Aylık limit zorunludur")
    @Positive(message = "Aylık limit sıfırdan büyük olmalıdır")
    private BigDecimal monthlyLimit;

    private BigDecimal yearlyLimit;
    private String currency = "TL";
}
