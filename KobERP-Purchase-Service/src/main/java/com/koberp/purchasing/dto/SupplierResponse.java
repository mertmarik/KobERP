package com.koberp.purchasing.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SupplierResponse {
    private Long id;
    private String code;
    private String name;
    private String sector;
    private String contact;
    private String phone;
    private String email;
    private String city;
    private Boolean isActive;
    private Long totalOrders;
    private BigDecimal totalSpent;
}
