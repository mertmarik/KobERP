package com.koberp.projectservice.dto;

import lombok.*;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ActivityReportResponse {

    private Long id;
    private Long projectId;
    private String customerName;
    private Integer reportMonth;
    private Integer reportYear;
    private String generatedContent;
    private LocalDateTime generatedAt;
    private String generatedBy;
}
