package com.koberp.fleet.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "fuel_records", schema = "fleet")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class FuelRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "vehicle_id", nullable = false)
    private Long vehicleId;

    @Column(name = "vehicle_plate", length = 20, nullable = false)
    private String vehiclePlate;

    @Column(name = "fuel_date", nullable = false)
    private LocalDate fuelDate;

    @Column(name = "current_km", nullable = false)
    private Integer currentKm;

    @Column(name = "liters", precision = 8, scale = 2, nullable = false)
    private BigDecimal liters;

    @Column(name = "price_per_liter", precision = 8, scale = 4, nullable = false)
    private BigDecimal pricePerLiter;

    @Column(name = "total_cost", precision = 12, scale = 2, nullable = false)
    private BigDecimal totalCost;

    @Column(name = "station", length = 200)
    private String station;

    /**
     * BENZIN | MOTORIN | LPG | ELEKTRIK
     */
    @Column(name = "fuel_type", length = 20, nullable = false)
    private String fuelType;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    @Column(name = "company_id", length = 100, nullable = false)
    private String companyId = "default";

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
        if (totalCost == null && liters != null && pricePerLiter != null) {
            totalCost = liters.multiply(pricePerLiter);
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
