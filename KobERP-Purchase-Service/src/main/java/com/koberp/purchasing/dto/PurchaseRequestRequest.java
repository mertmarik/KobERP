package com.koberp.purchasing.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PurchaseRequestRequest {

    @NotBlank(message = "Request number is required")
    private String reqNo;

    @NotBlank(message = "Requested by is required")
    private String requestedBy;

    private String department;
    private String note;

    @Valid
    private List<PurchaseRequestItemRequest> items;
}
