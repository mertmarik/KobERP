package com.koberp.expense.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDate;
import java.util.List;

@Data
public class ExpenseReportRequest {

    @NotBlank(message = "Başlık zorunludur")
    @Size(max = 255, message = "Başlık 255 karakteri aşamaz")
    private String title;

    private String description;

    @NotBlank(message = "Çalışan ID zorunludur")
    private String employeeId;

    private String employeeName;
    private String departmentId;
    private String currency = "TL";
    private LocalDate periodStart;
    private LocalDate periodEnd;
    private String projectId;
    private String projectName;

    @Valid
    private List<ExpenseItemRequest> items;
}
