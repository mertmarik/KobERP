package com.koberp.fleet.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "vehicles", schema = "fleet")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Vehicle {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "plate_number", length = 20, nullable = false, unique = true)
    private String plateNumber;

    @Column(name = "vehicle_type", length = 20, nullable = false)
    private String vehicleType; // OWNED / RENTED

    @Column(name = "brand", length = 100)
    private String brand;

    @Column(name = "model", length = 100)
    private String model;

    @Column(name = "model_year")
    private Integer modelYear;

    @Column(name = "registration_no", length = 100)
    private String registrationNo;

    @Column(name = "assigned_employee_id", length = 100)
    private String assignedEmployeeId;

    @Column(name = "assigned_employee_name", length = 200)
    private String assignedEmployeeName;

    @Column(name = "current_km")
    private Integer currentKm;

    @Column(name = "status", length = 20, nullable = false)
    private String status = "ACTIVE"; // ACTIVE / PASSIVE

    @Column(name = "traffic_insurance_expiry")
    private LocalDate trafficInsuranceExpiry;

    @Column(name = "kasko_expiry")
    private LocalDate kaskoExpiry;

    @Column(name = "inspection_expiry")
    private LocalDate inspectionExpiry;

    @Column(name = "next_maintenance_date")
    private LocalDate nextMaintenanceDate;

    @Column(name = "next_maintenance_km")
    private Integer nextMaintenanceKm;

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
