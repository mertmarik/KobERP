package com.koberp.projectservice.service;

import com.koberp.projectservice.dto.*;
import com.koberp.projectservice.entity.Milestone;
import com.koberp.projectservice.entity.Project;
import com.koberp.projectservice.exception.ResourceNotFoundException;
import com.koberp.projectservice.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.concurrent.atomic.AtomicLong;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final MilestoneRepository milestoneRepository;
    private final ProjectTeamMemberRepository teamMemberRepository;
    private final TimesheetEntryRepository timesheetEntryRepository;

    private final AtomicLong projectCounter = new AtomicLong(System.currentTimeMillis() % 100000);

    public List<ProjectResponse> getAllProjects(String companyId) {
        return projectRepository.findAllByCompanyId(companyId).stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public ProjectResponse getProjectById(Long id, String companyId) {
        Project project = projectRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Proje bulunamadı: " + id));
        return toResponse(project);
    }

    public ProjectResponse createProject(ProjectRequest request, String companyId) {
        String projectNo = "PRJ-" + String.format("%06d", projectCounter.incrementAndGet());
        while (projectRepository.existsByProjectNo(projectNo)) {
            projectNo = "PRJ-" + String.format("%06d", projectCounter.incrementAndGet());
        }

        Project project = Project.builder()
                .projectNo(projectNo)
                .companyId(companyId)
                .title(request.getTitle())
                .description(request.getDescription())
                .customerName(request.getCustomerName())
                .customerContactInfo(request.getCustomerContactInfo())
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .budget(request.getBudget())
                .billingType(request.getBillingType())
                .status(request.getStatus() != null ? request.getStatus() : Project.ProjectStatus.PLANNING)
                .projectManagerId(request.getProjectManagerId())
                .projectManagerName(request.getProjectManagerName())
                .totalActualCost(BigDecimal.ZERO)
                .build();

        Project saved = projectRepository.save(project);
        log.info("Proje oluşturuldu: {} - {}", saved.getProjectNo(), saved.getTitle());
        return toResponse(saved);
    }

    public ProjectResponse updateProject(Long id, ProjectRequest request, String companyId) {
        Project project = projectRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Proje bulunamadı: " + id));

        project.setTitle(request.getTitle());
        project.setDescription(request.getDescription());
        project.setCustomerName(request.getCustomerName());
        project.setCustomerContactInfo(request.getCustomerContactInfo());
        project.setStartDate(request.getStartDate());
        project.setEndDate(request.getEndDate());
        project.setBudget(request.getBudget());
        project.setBillingType(request.getBillingType());
        if (request.getStatus() != null) project.setStatus(request.getStatus());
        project.setProjectManagerId(request.getProjectManagerId());
        project.setProjectManagerName(request.getProjectManagerName());

        Project saved = projectRepository.save(project);
        log.info("Proje güncellendi: {} - {}", saved.getProjectNo(), saved.getTitle());
        return toResponse(saved);
    }

    public void deleteProject(Long id, String companyId) {
        Project project = projectRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Proje bulunamadı: " + id));
        projectRepository.delete(project);
        log.info("Proje silindi: {}", project.getProjectNo());
    }

    public List<ProjectResponse> searchProjects(String query, String companyId) {
        return projectRepository.searchProjectsByCompanyId(query, companyId).stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public List<ProjectResponse> getProjectsByStatus(Project.ProjectStatus status, String companyId) {
        return projectRepository.findByStatusAndCompanyId(status, companyId).stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public List<ProjectResponse> getProjectsByManager(Long managerId, String companyId) {
        return projectRepository.findByProjectManagerIdAndCompanyId(managerId, companyId).stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public ProjectDashboardResponse getProjectDashboard(Long projectId, String companyId) {
        Project project = projectRepository.findByIdAndCompanyId(projectId, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Proje bulunamadı: " + projectId));

        BigDecimal approvedHours = timesheetEntryRepository.sumApprovedHoursByProjectId(projectId);
        BigDecimal approvedCost = timesheetEntryRepository.sumApprovedCostByProjectId(projectId);
        Long teamSize = teamMemberRepository.countByProjectIdAndActiveTrue(projectId);
        Long totalMilestones = milestoneRepository.countByProjectId(projectId);
        Long completedMilestones = milestoneRepository.countByProjectIdAndStatus(projectId, Milestone.MilestoneStatus.COMPLETED);

        BigDecimal budget = project.getBudget() != null ? project.getBudget() : BigDecimal.ZERO;
        BigDecimal profitAmount = budget.subtract(approvedCost);
        BigDecimal profitMargin = BigDecimal.ZERO;
        if (budget.compareTo(BigDecimal.ZERO) > 0) {
            profitMargin = profitAmount.multiply(new BigDecimal("100")).divide(budget, 2, RoundingMode.HALF_UP);
        }

        Double milestoneProgress = totalMilestones > 0
                ? (completedMilestones.doubleValue() / totalMilestones.doubleValue()) * 100.0
                : 0.0;

        List<ProjectDashboardResponse.TeamCostBreakdown> teamBreakdown =
                timesheetEntryRepository.getTeamCostBreakdown(projectId).stream()
                        .map(row -> ProjectDashboardResponse.TeamCostBreakdown.builder()
                                .employeeId((Long) row[0])
                                .employeeName((String) row[1])
                                .totalHours((BigDecimal) row[2])
                                .totalCost((BigDecimal) row[3])
                                .build())
                        .collect(Collectors.toList());

        List<MilestoneResponse> milestoneResponses = milestoneRepository.findByProjectIdOrderBySortOrderAsc(projectId)
                .stream()
                .map(this::toMilestoneResponse)
                .collect(Collectors.toList());

        return ProjectDashboardResponse.builder()
                .projectId(project.getId())
                .projectNo(project.getProjectNo())
                .projectTitle(project.getTitle())
                .customerName(project.getCustomerName())
                .budget(budget)
                .totalActualCost(approvedCost)
                .profitMargin(profitMargin)
                .profitAmount(profitAmount)
                .totalApprovedHours(approvedHours)
                .teamSize(teamSize)
                .totalMilestones(totalMilestones)
                .completedMilestones(completedMilestones)
                .milestoneProgressPercent(milestoneProgress)
                .teamCostBreakdown(teamBreakdown)
                .milestones(milestoneResponses)
                .build();
    }

    private ProjectResponse toResponse(Project project) {
        BigDecimal approvedHours = timesheetEntryRepository.sumApprovedHoursByProjectId(project.getId());
        BigDecimal approvedCost = timesheetEntryRepository.sumApprovedCostByProjectId(project.getId());
        Long teamSize = teamMemberRepository.countByProjectIdAndActiveTrue(project.getId());
        Long totalMilestones = milestoneRepository.countByProjectId(project.getId());
        Long completedMilestones = milestoneRepository.countByProjectIdAndStatus(project.getId(), Milestone.MilestoneStatus.COMPLETED);

        BigDecimal budget = project.getBudget() != null ? project.getBudget() : BigDecimal.ZERO;
        BigDecimal profitMargin = BigDecimal.ZERO;
        if (budget.compareTo(BigDecimal.ZERO) > 0) {
            profitMargin = budget.subtract(approvedCost)
                    .multiply(new BigDecimal("100"))
                    .divide(budget, 2, RoundingMode.HALF_UP);
        }

        // Update actual cost on entity
        project.setTotalActualCost(approvedCost);
        projectRepository.save(project);

        return ProjectResponse.builder()
                .id(project.getId())
                .projectNo(project.getProjectNo())
                .title(project.getTitle())
                .description(project.getDescription())
                .customerName(project.getCustomerName())
                .customerContactInfo(project.getCustomerContactInfo())
                .startDate(project.getStartDate())
                .endDate(project.getEndDate())
                .budget(project.getBudget())
                .billingType(project.getBillingType())
                .status(project.getStatus())
                .projectManagerId(project.getProjectManagerId())
                .projectManagerName(project.getProjectManagerName())
                .totalActualCost(approvedCost)
                .profitMargin(profitMargin)
                .teamSize(teamSize)
                .milestoneCount(totalMilestones)
                .completedMilestones(completedMilestones)
                .totalApprovedHours(approvedHours)
                .createdAt(project.getCreatedAt())
                .updatedAt(project.getUpdatedAt())
                .build();
    }

    private MilestoneResponse toMilestoneResponse(Milestone milestone) {
        return MilestoneResponse.builder()
                .id(milestone.getId())
                .projectId(milestone.getProject().getId())
                .name(milestone.getName())
                .description(milestone.getDescription())
                .sortOrder(milestone.getSortOrder())
                .startDate(milestone.getStartDate())
                .endDate(milestone.getEndDate())
                .status(milestone.getStatus())
                .createdAt(milestone.getCreatedAt())
                .updatedAt(milestone.getUpdatedAt())
                .build();
    }
}
