package com.koberp.fleet.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class StatusUpdateRequest {

    @NotBlank(message = "Durum boş olamaz")
    private String status;
}
