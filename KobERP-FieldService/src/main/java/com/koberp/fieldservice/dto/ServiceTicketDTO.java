package com.koberp.fieldservice.dto;

import com.koberp.fieldservice.entity.ServiceTicket;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ServiceTicketDTO {

    private Long id;
    private String ticketNo;

    private Long installedDeviceId;
    private String serialNumber;

    @NotBlank(message = "Müşteri adı zorunludur")
    private String customerName;
    private String customerPhone;
    private String customerEmail;

    @NotNull(message = "Kanal zorunludur")
    private ServiceTicket.Channel channel;

    @NotNull(message = "Kategori zorunludur")
    private ServiceTicket.Category category;

    @NotNull(message = "Öncelik zorunludur")
    private ServiceTicket.Priority priority;

    private ServiceTicket.TicketStatus status;

    @NotBlank(message = "Konu zorunludur")
    private String subject;
    private String description;

    private String aiClassification;

    private Long assignedTechnicianId;
    private String assignedTechnicianName;

    private LocalDateTime slaDeadline;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime resolvedAt;
    private LocalDateTime closedAt;
}
