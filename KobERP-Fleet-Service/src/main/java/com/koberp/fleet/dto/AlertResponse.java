package com.koberp.fleet.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AlertResponse {

    private Long vehicleId;
    private String plateNumber;
    private String brand;
    private String model;
    private String alertType;       // TRAFIK_SIGORTASI / KASKO / MUAYENE / BAKIM
    private String alertTypeLabel;  // Human-readable Turkish label
    private LocalDate expiryDate;
    private Integer daysRemaining;
    private String alertLevel;      // DANGER (0-7) / WARNING (8-30)
}
