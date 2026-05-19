package com.koberp.user.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateCompanyRequest {
    @NotBlank(message = "id boş olamaz")
    private String id;

    @NotBlank(message = "name boş olamaz")
    private String name;
}
