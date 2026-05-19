package com.koberp.fleet.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class MaintenanceRecordRequest {

    @NotNull(message = "Araç ID boş olamaz")
    private Long vehicleId;

    @NotBlank(message = "Bakım tipi boş olamaz")
    private String maintenanceType; // BAKIM / MUAYENE / TRAFIK_SIGORTASI / KASKO / DIGER

    private String description;

    @NotNull(message = "Bakım tarihi boş olamaz")
    private LocalDate maintenanceDate;

    private BigDecimal cost;
    private String serviceProvider;
    private Integer currentKm;
    private LocalDate nextDate;
    private String notes;
}
