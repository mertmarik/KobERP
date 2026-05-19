package com.koberp.fleet.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class FuelRecordRequest {

    @NotNull(message = "Araç ID boş olamaz")
    private Long vehicleId;

    @NotNull(message = "Yakıt tarihi boş olamaz")
    private LocalDate fuelDate;

    @NotNull(message = "Kilometre boş olamaz")
    private Integer currentKm;

    @NotNull(message = "Litre bilgisi boş olamaz")
    @DecimalMin(value = "0.01", message = "Litre 0'dan büyük olmalıdır")
    private BigDecimal liters;

    @NotNull(message = "Litre fiyatı boş olamaz")
    @DecimalMin(value = "0.01", message = "Litre fiyatı 0'dan büyük olmalıdır")
    private BigDecimal pricePerLiter;

    private BigDecimal totalCost;

    private String station;

    @NotBlank(message = "Yakıt tipi boş olamaz")
    private String fuelType; // BENZIN / MOTORIN / LPG / ELEKTRIK

    private String notes;
}
