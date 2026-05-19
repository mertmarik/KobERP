package com.koberp.fleet.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;

@Data
public class VehicleRequest {

    @NotBlank(message = "Plaka numarası boş olamaz")
    private String plateNumber;

    @NotBlank(message = "Araç tipi boş olamaz")
    private String vehicleType; // OWNED / RENTED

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
}
