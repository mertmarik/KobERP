package com.koberp.projectservice.dto;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TeamMemberResponse {

    private Long id;
    private Long projectId;
    private Long employeeId;
    private String employeeName;
    private String role;
    private BigDecimal hourlyCost;
    private LocalDate joinedAt;
    private LocalDate leftAt;
    private Boolean active;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
