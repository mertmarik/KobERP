package com.koberp.expense.dto;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class ProjectResponse {
    private Long id;
    private String code;
    private String name;
    private String description;
    private String departmentId;
    private Boolean isActive;
    private LocalDateTime createdAt;
}
