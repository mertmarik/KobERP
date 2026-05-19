package com.koberp.projectservice.dto;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TimesheetApprovalRequest {

    private String rejectionReason;
}
