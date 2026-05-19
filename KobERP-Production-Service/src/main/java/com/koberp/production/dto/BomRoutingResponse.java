package com.koberp.production.dto;

import lombok.*;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BomRoutingResponse {
    private Long id;
    private Long workstationId;
    private String workstationName;
    private Integer stepOrder;
    private String operationName;
    private Integer durationMinutes;
    private String description;
}
