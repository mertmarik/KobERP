package com.koberp.fleet.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
public class FuelRecordResponse {

    private Long id;
    private Long vehicleId;
    private String vehiclePlate;
    private LocalDate fuelDate;
    private Integer currentKm;
    private BigDecimal liters;
    private BigDecimal pricePerLiter;
    private BigDecimal totalCost;
    private String station;
    private String fuelType;
    private String notes;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
