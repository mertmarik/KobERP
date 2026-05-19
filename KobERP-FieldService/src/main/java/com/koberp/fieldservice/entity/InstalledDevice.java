package com.koberp.fieldservice.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "installed_devices", schema = "field_service")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InstalledDevice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String serialNumber;

    private Long stockId;
    private String stockName;

    private Long saleId;
    private String customerName;
    private String customerPhone;
    private String customerEmail;
    private String customerAddress;

    private LocalDate installationDate;
    private LocalDate warrantyStartDate;
    private LocalDate warrantyEndDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private WarrantyType warrantyType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private DeviceStatus status;

    private String location;
    private String notes;

    @Column(name = "company_id", length = 100, nullable = false)
    private String companyId = "default";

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

    public enum WarrantyType {
        STANDARD, EXTENDED, NONE
    }

    public enum DeviceStatus {
        ACTIVE, INACTIVE, UNDER_REPAIR, RETIRED
    }
}
