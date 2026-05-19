package com.koberp.fieldservice.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "maintenance_schedules", schema = "field_service")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MaintenanceSchedule {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long installedDeviceId;

    private String deviceSerialNumber;
    private String customerName;

    private LocalDate scheduledDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private MaintenanceType maintenanceType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ScheduleStatus status;

    private Long assignedTechnicianId;
    private String assignedTechnicianName;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "company_id", length = 100, nullable = false)
    private String companyId = "default";

    private LocalDate completedDate;

    @Column(updatable = false)
    private LocalDateTime createdAt;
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

    public enum MaintenanceType {
        PERIODIC, CONDITIONAL, PREVENTIVE
    }

    public enum ScheduleStatus {
        PLANNED, COMPLETED, OVERDUE, CANCELLED
    }
}
