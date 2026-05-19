package com.koberp.projectservice.dto;

import lombok.*;

import java.math.BigDecimal;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProjectDashboardResponse {

    private Long projectId;
    private String projectNo;
    private String projectTitle;
    private String customerName;
    private BigDecimal budget;
    private BigDecimal totalActualCost;
    private BigDecimal profitMargin;
    private BigDecimal profitAmount;
    private BigDecimal totalApprovedHours;
    private Long teamSize;
    private Long totalMilestones;
    private Long completedMilestones;
    private Double milestoneProgressPercent;
    private List<TeamCostBreakdown> teamCostBreakdown;
    private List<MilestoneResponse> milestones;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class TeamCostBreakdown {
        private Long employeeId;
        private String employeeName;
        private BigDecimal totalHours;
        private BigDecimal totalCost;
    }
}
