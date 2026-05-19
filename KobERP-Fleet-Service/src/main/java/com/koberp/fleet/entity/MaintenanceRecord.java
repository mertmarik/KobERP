package com.koberp.fleet.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "maintenance_records", schema = "fleet")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class MaintenanceRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "vehicle_id", nullable = false)
    private Long vehicleId;

    @Column(name = "vehicle_plate", length = 20, nullable = false)
    private String vehiclePlate;

    /**
     * BAKIM | MUAYENE | TRAFIK_SIGORTASI | KASKO | DIGER
     */
    @Column(name = "maintenance_type", length = 50, nullable = false)
    private String maintenanceType;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "maintenance_date", nullable = false)
    private LocalDate maintenanceDate;

    @Column(name = "cost", precision = 12, scale = 2)
    private BigDecimal cost;

    @Column(name = "service_provider", length = 200)
    private String serviceProvider;

    @Column(name = "current_km")
    private Integer currentKm;

    @Column(name = "next_date")
    private LocalDate nextDate;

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
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
