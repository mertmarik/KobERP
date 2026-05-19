package com.koberp.qualityservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDate;

@Data
public class DofTaskRequest {

    @NotBlank(message = "Görev başlığı zorunludur")
    @Size(max = 200, message = "Başlık en fazla 200 karakter olabilir")
    private String title;

    private String description;

    @Size(max = 100)
    private String assignedTo;

    private LocalDate dueDate;

    private String notes;
}
