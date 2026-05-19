package com.koberp.expense.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ProjectRequest {

    @NotBlank(message = "Proje kodu zorunludur")
    @Size(max = 50, message = "Proje kodu 50 karakteri aşamaz")
    private String code;

    @NotBlank(message = "Proje adı zorunludur")
    @Size(max = 255, message = "Proje adı 255 karakteri aşamaz")
    private String name;

    private String description;
    private String departmentId;
}
