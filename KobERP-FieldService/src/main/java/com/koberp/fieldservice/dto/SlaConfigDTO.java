package com.koberp.fieldservice.dto;

import com.koberp.fieldservice.entity.ServiceTicket;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SlaConfigDTO {

    private Long id;

    @NotNull(message = "Kategori zorunludur")
    private ServiceTicket.Category category;

    @NotNull(message = "Öncelik zorunludur")
    private ServiceTicket.Priority priority;

    private int responseTimeHours;
    private int resolutionTimeHours;
    private boolean isActive;
}
