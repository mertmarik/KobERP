package com.koberp.fleet.dto;

import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
public class VehicleResponse {

    private Long id;
    private String plateNumber;
    private String vehicleType;
    private String brand;
    private String model;
    private Integer modelYear;
    private String registrationNo;
    private String assignedEmployeeId;
    private String assignedEmployeeName;
    private Integer currentKm;
    private String status;
    private LocalDate trafficInsuranceExpiry;
    private LocalDate kaskoExpiry;
    private LocalDate inspectionExpiry;
    private LocalDate nextMaintenanceDate;
    private Integer nextMaintenanceKm;
    private String notes;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    // Alert days remaining (calculated, not stored)
    private Integer trafficInsuranceDaysRemaining;
    private Integer kaskoDaysRemaining;
    private Integer inspectionDaysRemaining;
    private Integer maintenanceDaysRemaining;
    private String alertLevel; // NONE / WARNING / DANGER
}
