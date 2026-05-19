package com.koberp.fieldservice.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "device_history", schema = "field_service")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DeviceHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long installedDeviceId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ActionType actionType;

    @Column(columnDefinition = "TEXT")
    private String description;

    private String performedBy;
    private LocalDateTime performedDate;
    private String notes;

    @Column(updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        if (performedDate == null) {
            performedDate = LocalDateTime.now();
        }
    }

    public enum ActionType {
        INSTALLATION, REPAIR, MAINTENANCE, WARRANTY_CLAIM, STATUS_CHANGE, NOTE
    }
}
