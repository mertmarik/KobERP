package com.koberp.production.dto;

import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkstationResponse {
    private Long id;
    private String code;
    private String name;
    private String description;
    private Integer dailyCapacity;
    private BigDecimal hourlyRate;
    private Boolean isActive;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
