package com.koberp.production.dto;

import jakarta.validation.constraints.*;
import lombok.*;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BomRoutingRequest {

    @NotNull(message = "Workstation ID is required")
    private Long workstationId;

    @NotNull(message = "Step order is required")
    @Min(value = 1, message = "Step order must be at least 1")
    private Integer stepOrder;

    @NotBlank(message = "Operation name is required")
    @Size(max = 255)
    private String operationName;

    @Min(value = 1, message = "Duration must be at least 1 minute")
    private Integer durationMinutes;

    @Size(max = 5000)
    private String description;
}
