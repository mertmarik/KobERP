package com.koberp.expense.dto;

import lombok.Data;

@Data
public class StatusUpdateRequest {
    private String status;
    private String reason;
    private String approvedBy;
}
