package com.koberp.production.dto;

import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkstationRequest {

    @NotBlank(message = "Name is required")
    @Size(max = 255)
    private String name;

    @Size(max = 5000)
    private String description;

    @Min(value = 1, message = "Daily capacity must be at least 1")
    private Integer dailyCapacity;

    @DecimalMin(value = "0.0", message = "Hourly rate must be positive")
    private BigDecimal hourlyRate;

    private Boolean isActive;
}
