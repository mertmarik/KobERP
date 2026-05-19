package com.koberp.projectservice.service;

import com.koberp.projectservice.dto.*;
import com.koberp.projectservice.entity.Milestone;
import com.koberp.projectservice.entity.Project;
import com.koberp.projectservice.entity.ProjectTeamMember;
import com.koberp.projectservice.entity.TimesheetEntry;
import com.koberp.projectservice.exception.*;
import com.koberp.projectservice.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class TimesheetService {

    private final TimesheetEntryRepository timesheetEntryRepository;
    private final ProjectRepository projectRepository;
    private final ProjectTeamMemberRepository teamMemberRepository;
    private final MilestoneRepository milestoneRepository;
    private final EmployeeInfoService employeeInfoService;

    public List<TimesheetEntryResponse> getAllTimesheets(String companyId) {
        return timesheetEntryRepository.findAllByCompanyId(companyId)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    public List<TimesheetEntryResponse> getMyTimesheets(Long employeeId, LocalDate startDate, LocalDate endDate, String companyId) {
        List<TimesheetEntry> entries;
        if (startDate != null && endDate != null) {
            entries = timesheetEntryRepository.findByEmployeeIdAndWorkDateBetweenAndCompanyId(employeeId, startDate, endDate, companyId);
        } else {
            entries = timesheetEntryRepository.findByEmployeeIdAndCompanyId(employeeId, companyId);
        }
        return entries.stream().map(this::toResponse).collect(Collectors.toList());
    }

    public List<TimesheetEntryResponse> getProjectTimesheets(Long projectId, LocalDate startDate, LocalDate endDate, String companyId) {
        List<TimesheetEntry> entries;
        if (startDate != null && endDate != null) {
            entries = timesheetEntryRepository.findByProjectIdAndWorkDateBetweenAndCompanyId(projectId, startDate, endDate, companyId);
        } else {
            entries = timesheetEntryRepository.findByProjectIdAndCompanyId(projectId, companyId);
        }
        return entries.stream().map(this::toResponse).collect(Collectors.toList());
    }

    public TimesheetEntryResponse createEntry(TimesheetEntryRequest request) {
        Project project = projectRepository.findById(request.getProjectId())
                .orElseThrow(() -> new ResourceNotFoundException("Proje bulunamadı: " + request.getProjectId()));

        // Validate employee is a team member
        ProjectTeamMember teamMember = teamMemberRepository
                .findByProjectIdAndEmployeeIdAndActiveTrue(request.getProjectId(), request.getEmployeeId())
                .orElseThrow(() -> new UnauthorizedTimesheetException(
                        "Bu çalışan projeye atanmamış. Efor girebilmek için proje ekibinde olması gerekir."));

        // Employee Service'ten güncel isim ve maaş bilgisini çek.
        // Böylece ekip üyesi ilk eklenirken hourlyCost=0 kalmış olsa bile, efor girişinde düzelir.
        Optional<EmployeeInfoService.EmployeeInfo> infoOpt =
                employeeInfoService.fetchEmployee(teamMember.getEmployeeId());
        applyEmployeeInfoToTeamMember(teamMember, infoOpt);

        // Efor kaydı için kullanılacak saatlik ücret: önce Employee Service'ten gelen (en taze)
        // değer, yoksa ekip üyesinde kayıtlı değer.
        BigDecimal effectiveHourlyCost = resolveEffectiveHourlyCost(teamMember, infoOpt);
        if (effectiveHourlyCost == null || effectiveHourlyCost.compareTo(BigDecimal.ZERO) == 0) {
            log.warn("Timesheet oluşturuluyor ama hourlyCost hesaplanamadı (employeeId={}, projectId={}). " +
                    "Çalışanın maaşı tanımlı değil ya da Employee Service erişilemez.",
                    teamMember.getEmployeeId(), request.getProjectId());
        }

        String milestoneName = null;
        if (request.getMilestoneId() != null) {
            Milestone milestone = milestoneRepository.findById(request.getMilestoneId())
                    .orElseThrow(() -> new ResourceNotFoundException("Aşama bulunamadı: " + request.getMilestoneId()));
            milestoneName = milestone.getName();
        }

        TimesheetEntry entry = TimesheetEntry.builder()
                .projectId(project.getId())
                .projectTitle(project.getTitle())
                .milestoneId(request.getMilestoneId())
                .milestoneName(milestoneName)
                .employeeId(request.getEmployeeId())
                .employeeName(teamMember.getEmployeeName())
                .workDate(request.getWorkDate())
                .hoursWorked(request.getHoursWorked())
                .description(request.getDescription())
                .hourlyCost(effectiveHourlyCost != null ? effectiveHourlyCost : BigDecimal.ZERO)
                .status(TimesheetEntry.TimesheetStatus.DRAFT)
                .build();

        TimesheetEntry saved = timesheetEntryRepository.save(entry);
        log.info("Timesheet girişi oluşturuldu: {} - {} saat - {} TL/saat - Proje: {}",
                teamMember.getEmployeeName(), request.getHoursWorked(),
                saved.getHourlyCost(), project.getProjectNo());
        return toResponse(saved);
    }

    public TimesheetEntryResponse updateEntry(Long id, TimesheetEntryRequest request) {
        TimesheetEntry entry = timesheetEntryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Timesheet girişi bulunamadı: " + id));

        if (entry.getStatus() != TimesheetEntry.TimesheetStatus.DRAFT) {
            throw new InvalidStatusTransitionException("Sadece TASLAK durumundaki girişler düzenlenebilir");
        }

        String milestoneName = null;
        if (request.getMilestoneId() != null) {
            Milestone milestone = milestoneRepository.findById(request.getMilestoneId())
                    .orElseThrow(() -> new ResourceNotFoundException("Aşama bulunamadı: " + request.getMilestoneId()));
            milestoneName = milestone.getName();
        }

        entry.setMilestoneId(request.getMilestoneId());
        entry.setMilestoneName(milestoneName);
        entry.setWorkDate(request.getWorkDate());
        entry.setHoursWorked(request.getHoursWorked());
        entry.setDescription(request.getDescription());

        // Eğer mevcut giriş hourlyCost=0 ise (eski kötü veri), Employee Service'ten tazele.
        if (entry.getHourlyCost() == null || entry.getHourlyCost().compareTo(BigDecimal.ZERO) == 0) {
            employeeInfoService.fetchEmployee(entry.getEmployeeId())
                    .filter(EmployeeInfoService.EmployeeInfo::hasHourlyCost)
                    .ifPresent(info -> entry.setHourlyCost(info.getHourlyCost()));
        }

        TimesheetEntry saved = timesheetEntryRepository.save(entry);
        log.info("Timesheet girişi güncellendi: {}", id);
        return toResponse(saved);
    }

    public void deleteEntry(Long id) {
        TimesheetEntry entry = timesheetEntryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Timesheet girişi bulunamadı: " + id));

        if (entry.getStatus() != TimesheetEntry.TimesheetStatus.DRAFT) {
            throw new InvalidStatusTransitionException("Sadece TASLAK durumundaki girişler silinebilir");
        }

        timesheetEntryRepository.delete(entry);
        log.info("Timesheet girişi silindi: {}", id);
    }

    public TimesheetEntryResponse submitEntry(Long id) {
        TimesheetEntry entry = timesheetEntryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Timesheet girişi bulunamadı: " + id));

        if (entry.getStatus() != TimesheetEntry.TimesheetStatus.DRAFT) {
            throw new InvalidStatusTransitionException("Sadece TASLAK durumundaki girişler onaya gönderilebilir");
        }

        entry.setStatus(TimesheetEntry.TimesheetStatus.PENDING_APPROVAL);
        TimesheetEntry saved = timesheetEntryRepository.save(entry);
        log.info("Timesheet girişi onaya gönderildi: {}", id);
        return toResponse(saved);
    }

    public TimesheetEntryResponse approveEntry(Long id, String approvedBy) {
        TimesheetEntry entry = timesheetEntryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Timesheet girişi bulunamadı: " + id));

        if (entry.getStatus() != TimesheetEntry.TimesheetStatus.PENDING_APPROVAL) {
            throw new InvalidStatusTransitionException("Sadece ONAY BEKLİYOR durumundaki girişler onaylanabilir");
        }

        entry.setStatus(TimesheetEntry.TimesheetStatus.APPROVED);
        entry.setApprovedBy(approvedBy);
        entry.setApprovedAt(LocalDateTime.now());
        entry.setRejectionReason(null);

        TimesheetEntry saved = timesheetEntryRepository.save(entry);

        // Update project actual cost
        BigDecimal totalApprovedCost = timesheetEntryRepository.sumApprovedCostByProjectId(entry.getProjectId());
        Project project = projectRepository.findById(entry.getProjectId()).orElse(null);
        if (project != null) {
            project.setTotalActualCost(totalApprovedCost);
            projectRepository.save(project);
        }

        log.info("Timesheet girişi onaylandı: {} - Maliyet: {} TL", id, saved.getTotalCost());
        return toResponse(saved);
    }

    public TimesheetEntryResponse rejectEntry(Long id, String approvedBy, String rejectionReason) {
        TimesheetEntry entry = timesheetEntryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Timesheet girişi bulunamadı: " + id));

        if (entry.getStatus() != TimesheetEntry.TimesheetStatus.PENDING_APPROVAL) {
            throw new InvalidStatusTransitionException("Sadece ONAY BEKLİYOR durumundaki girişler reddedilebilir");
        }

        entry.setStatus(TimesheetEntry.TimesheetStatus.REJECTED);
        entry.setApprovedBy(approvedBy);
        entry.setApprovedAt(LocalDateTime.now());
        entry.setRejectionReason(rejectionReason);

        TimesheetEntry saved = timesheetEntryRepository.save(entry);
        log.info("Timesheet girişi reddedildi: {} - Sebep: {}", id, rejectionReason);
        return toResponse(saved);
    }

    public List<TimesheetEntryResponse> getPendingApprovals(Long managerId, String companyId) {
        return timesheetEntryRepository.findPendingApprovalsByManagerIdAndCompanyId(managerId, companyId).stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public List<TimesheetEntryResponse> getAllPendingApprovals(String companyId) {
        return timesheetEntryRepository.findAllPendingApprovalsByCompanyId(companyId).stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public List<TimesheetEntryResponse> bulkSubmit(List<Long> ids) {
        return ids.stream().map(this::submitEntry).collect(Collectors.toList());
    }

    public List<TimesheetEntryResponse> bulkApprove(List<Long> ids, String approvedBy) {
        return ids.stream().map(id -> approveEntry(id, approvedBy)).collect(Collectors.toList());
    }

    public EmployeeTimesheetSummaryResponse getEmployeeSummary(Long employeeId) {
        BigDecimal totalHours = timesheetEntryRepository.sumApprovedHoursByEmployeeId(employeeId);
        Long totalProjects = timesheetEntryRepository.countDistinctProjectsByEmployeeId(employeeId);
        Long approvedEntries = timesheetEntryRepository.countApprovedByEmployeeId(employeeId);
        Long reviewedEntries = timesheetEntryRepository.countReviewedByEmployeeId(employeeId);

        Double approvalRate = reviewedEntries > 0
                ? (approvedEntries.doubleValue() / reviewedEntries.doubleValue()) * 100.0
                : 100.0;

        String employeeName = "";
        List<TimesheetEntry> entries = timesheetEntryRepository.findByEmployeeId(employeeId);
        if (!entries.isEmpty()) {
            employeeName = entries.get(0).getEmployeeName();
        }

        return EmployeeTimesheetSummaryResponse.builder()
                .employeeId(employeeId)
                .employeeName(employeeName)
                .totalApprovedHours(totalHours)
                .totalProjectsWorked(totalProjects)
                .approvedEntries(approvedEntries)
                .totalReviewedEntries(reviewedEntries)
                .approvalRate(approvalRate)
                .build();
    }

    private TimesheetEntryResponse toResponse(TimesheetEntry entry) {
        return TimesheetEntryResponse.builder()
                .id(entry.getId())
                .projectId(entry.getProjectId())
                .projectTitle(entry.getProjectTitle())
                .milestoneId(entry.getMilestoneId())
                .milestoneName(entry.getMilestoneName())
                .employeeId(entry.getEmployeeId())
                .employeeName(entry.getEmployeeName())
                .workDate(entry.getWorkDate())
                .hoursWorked(entry.getHoursWorked())
                .description(entry.getDescription())
                .hourlyCost(entry.getHourlyCost())
                .totalCost(entry.getTotalCost())
                .status(entry.getStatus())
                .rejectionReason(entry.getRejectionReason())
                .approvedBy(entry.getApprovedBy())
                .approvedAt(entry.getApprovedAt())
                .createdAt(entry.getCreatedAt())
                .updatedAt(entry.getUpdatedAt())
                .build();
    }

    /**
     * Employee Service'ten gelen bilgiyi ekip üyesi kaydına uygular. Bir şey değişirse DB'ye yazar.
     */
    private void applyEmployeeInfoToTeamMember(ProjectTeamMember member,
                                               Optional<EmployeeInfoService.EmployeeInfo> infoOpt) {
        if (infoOpt.isEmpty()) {
            return;
        }
        EmployeeInfoService.EmployeeInfo info = infoOpt.get();
        boolean changed = false;

        if (info.hasName() && !info.getFullName().equals(member.getEmployeeName())) {
            member.setEmployeeName(info.getFullName());
            changed = true;
        }

        if (info.hasHourlyCost()) {
            BigDecimal current = member.getHourlyCost();
            if (current == null || current.compareTo(info.getHourlyCost()) != 0) {
                member.setHourlyCost(info.getHourlyCost());
                changed = true;
            }
        }

        if (changed) {
            teamMemberRepository.save(member);
            log.info("Ekip üyesi bilgileri Employee Service ile senkron edildi: employeeId={}, name={}, hourlyCost={}",
                    member.getEmployeeId(), member.getEmployeeName(), member.getHourlyCost());
        }
    }

    /**
     * Timesheet satırı için kullanılacak saatlik ücreti belirler.
     * Öncelik: (1) Employee Service'ten taze değer, (2) ekip üyesinde kayıtlı değer.
     */
    private BigDecimal resolveEffectiveHourlyCost(ProjectTeamMember member,
                                                  Optional<EmployeeInfoService.EmployeeInfo> infoOpt) {
        if (infoOpt.isPresent() && infoOpt.get().hasHourlyCost()) {
            return infoOpt.get().getHourlyCost();
        }
        return member.getHourlyCost();
    }
}
