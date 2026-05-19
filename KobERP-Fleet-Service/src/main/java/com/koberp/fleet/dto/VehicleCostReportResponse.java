package com.koberp.fleet.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class VehicleCostReportResponse {

    private Long vehicleId;
    private String plateNumber;
    private String brand;
    private String model;
    private String assignedEmployeeName;
    private BigDecimal totalFuelCost;
    private BigDecimal totalMaintenanceCost;
    private BigDecimal totalCost;
    private BigDecimal totalLiters;
    private Integer totalKmDriven;   // max km - min km in period (from fuel records)
    private BigDecimal avgFuelPer100km; // liters / km * 100
}
