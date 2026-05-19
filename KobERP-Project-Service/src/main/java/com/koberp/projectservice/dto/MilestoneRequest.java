package com.koberp.projectservice.dto;

import com.koberp.projectservice.entity.Milestone;
import jakarta.validation.constraints.*;
import lombok.*;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MilestoneRequest {

    @NotBlank(message = "Aşama adı zorunludur")
    @Size(max = 200)
    private String name;

    private String description;

    private Integer sortOrder;

    private LocalDate startDate;
    private LocalDate endDate;

    private Milestone.MilestoneStatus status;
}
