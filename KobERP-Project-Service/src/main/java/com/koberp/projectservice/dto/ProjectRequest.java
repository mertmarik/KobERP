package com.koberp.projectservice.dto;

import com.koberp.projectservice.entity.Project;
import jakarta.validation.constraints.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProjectRequest {

    @NotBlank(message = "Proje başlığı zorunludur")
    @Size(max = 200)
    private String title;

    private String description;

    @NotBlank(message = "Müşteri adı zorunludur")
    @Size(max = 200)
    private String customerName;

    @Size(max = 500)
    private String customerContactInfo;

    private LocalDate startDate;
    private LocalDate endDate;

    @Positive(message = "Bütçe pozitif olmalıdır")
    private BigDecimal budget;

    @NotNull(message = "Faturalandırma tipi zorunludur")
    private Project.BillingType billingType;

    private Project.ProjectStatus status;

    private Long projectManagerId;
    private String projectManagerName;
}
