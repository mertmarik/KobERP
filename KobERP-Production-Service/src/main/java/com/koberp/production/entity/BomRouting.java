package com.koberp.production.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "bom_routings", schema = "production")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BomRouting {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bom_id", nullable = false)
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private Bom bom;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "workstation_id", nullable = false)
    private Workstation workstation;

    @Column(name = "step_order", nullable = false)
    private Integer stepOrder;

    @Column(name = "operation_name", length = 255)
    private String operationName;

    @Column(name = "duration_minutes")
    private Integer durationMinutes;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;
}
