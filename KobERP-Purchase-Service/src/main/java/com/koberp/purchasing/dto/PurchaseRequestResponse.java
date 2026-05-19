package com.koberp.purchasing.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PurchaseRequestResponse {
    private Long id;
    private String reqNo;
    private String requestedBy;
    private String department;
    private LocalDate date;
    private String status;
    private String note;
    private List<PurchaseRequestItemResponse> items;
}
