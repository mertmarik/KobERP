package com.koberp.projectservice.dto;

import jakarta.validation.constraints.*;
import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TeamMemberRequest {

    @NotNull(message = "Çalışan ID zorunludur")
    private Long employeeId;

    @Size(max = 100)
    private String role;

    @Size(max = 200)
    private String employeeName;
}
