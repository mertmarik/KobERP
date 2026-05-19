package com.koberp.fieldservice.dto;

import com.koberp.fieldservice.entity.MaintenanceSchedule;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MaintenanceScheduleDTO {

    private Long id;

    @NotNull(message = "Cihaz ID zorunludur")
    private Long installedDeviceId;

    private String deviceSerialNumber;
    private String customerName;

    @NotNull(message = "Planlanan tarih zorunludur")
    private LocalDate scheduledDate;

    @NotNull(message = "Bakım tipi zorunludur")
    private MaintenanceSchedule.MaintenanceType maintenanceType;

    private MaintenanceSchedule.ScheduleStatus status;

    private Long assignedTechnicianId;
    private String assignedTechnicianName;

    private String notes;
    private LocalDate completedDate;
}
