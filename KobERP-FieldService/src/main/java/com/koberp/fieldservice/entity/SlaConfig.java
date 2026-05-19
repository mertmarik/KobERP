package com.koberp.fieldservice.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "sla_configs", schema = "field_service")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SlaConfig {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ServiceTicket.Category category;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ServiceTicket.Priority priority;

    private int responseTimeHours;
    private int resolutionTimeHours;

    private boolean isActive;

    @jakarta.persistence.Column(name = "company_id", length = 100, nullable = false)
    private String companyId = "default";
}
