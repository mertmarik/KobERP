package com.koberp.projectservice.dto;

import com.koberp.projectservice.entity.Project;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProjectResponse {

    private Long id;
    private String projectNo;
    private String title;
    private String description;
    private String customerName;
    private String customerContactInfo;
    private LocalDate startDate;
    private LocalDate endDate;
    private BigDecimal budget;
    private Project.BillingType billingType;
    private Project.ProjectStatus status;
    private Long projectManagerId;
    private String projectManagerName;
    private BigDecimal totalActualCost;
    private BigDecimal profitMargin;
    private Long teamSize;
    private Long milestoneCount;
    private Long completedMilestones;
    private BigDecimal totalApprovedHours;
    private List<MilestoneResponse> milestones;
    private List<TeamMemberResponse> teamMembers;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
