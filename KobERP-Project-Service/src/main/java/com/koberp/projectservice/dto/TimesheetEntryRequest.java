package com.koberp.projectservice.dto;

import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TimesheetEntryRequest {

    @NotNull(message = "Proje ID zorunludur")
    private Long projectId;

    private Long milestoneId;

    @NotNull(message = "Çalışan ID zorunludur")
    private Long employeeId;

    @NotNull(message = "Çalışma tarihi zorunludur")
    private LocalDate workDate;

    @NotNull(message = "Çalışma saati zorunludur")
    @DecimalMin(value = "0.25", message = "Minimum 0.25 saat girilebilir")
    @DecimalMax(value = "24.0", message = "Maksimum 24 saat girilebilir")
    private BigDecimal hoursWorked;

    @Size(max = 2000)
    private String description;
}
