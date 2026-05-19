package com.koberp.fleet.dto;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
public class MaintenanceRecordResponse {

    private Long id;
    private Long vehicleId;
    private String vehiclePlate;
    private String maintenanceType;
    private String description;
    private LocalDate maintenanceDate;
    private BigDecimal cost;
    private String serviceProvider;
    private Integer currentKm;
    private LocalDate nextDate;
    private String notes;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
