package com.koberp.qualityservice.entity;

import com.koberp.qualityservice.entity.enums.DofSeverity;
import com.koberp.qualityservice.entity.enums.DofSourceType;
import com.koberp.qualityservice.entity.enums.DofStatus;
import com.koberp.qualityservice.entity.enums.DofType;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.SQLDelete;
import org.hibernate.annotations.SQLRestriction;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "dof_records", schema = "quality")
@SQLDelete(sql = "UPDATE quality.dof_records SET deleted = true WHERE id = ?")
@SQLRestriction("deleted = false")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DofRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "dof_no", nullable = false, unique = true, length = 30)
    private String dofNo;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(name = "dof_type", nullable = false, length = 30)
    private DofType dofType;

    @Enumerated(EnumType.STRING)
    @Column(name = "source_type", nullable = false, length = 30)
    private DofSourceType sourceType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private DofSeverity severity;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private DofStatus status;

    @Column(name = "detected_by", length = 100)
    private String detectedBy;

    @Column(name = "detected_at")
    private LocalDateTime detectedAt;

    @Column(name = "department", length = 100)
    private String department;

    @Column(name = "reported_by", length = 100)
    private String reportedBy;

    @Column(name = "root_cause_analysis", columnDefinition = "TEXT")
    private String rootCauseAnalysis;

    @Column(name = "corrective_action", columnDefinition = "TEXT")
    private String correctiveAction;

    @Column(name = "preventive_action", columnDefinition = "TEXT")
    private String preventiveAction;

    @Column(name = "closure_report", columnDefinition = "TEXT")
    private String closureReport;

    @Column(name = "target_date")
    private LocalDate targetDate;

    @Column(name = "closed_date")
    private LocalDate closedDate;

    @Column(name = "closed_by", length = 100)
    private String closedBy;

    @OneToMany(mappedBy = "dofRecord", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @Builder.Default
    private List<DofTask> tasks = new ArrayList<>();

    @Column(nullable = false)
    private boolean deleted = false;

    @Column(name = "created_by", length = 100)
    private String createdBy;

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
        if (status == null) status = DofStatus.ACIK;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
