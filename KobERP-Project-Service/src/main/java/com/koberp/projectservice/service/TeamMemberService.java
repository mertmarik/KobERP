package com.koberp.projectservice.service;

import com.koberp.projectservice.dto.TeamMemberRequest;
import com.koberp.projectservice.dto.TeamMemberResponse;
import com.koberp.projectservice.entity.Project;
import com.koberp.projectservice.entity.ProjectTeamMember;
import com.koberp.projectservice.exception.ResourceNotFoundException;
import com.koberp.projectservice.repository.ProjectRepository;
import com.koberp.projectservice.repository.ProjectTeamMemberRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class TeamMemberService {

    private final ProjectTeamMemberRepository teamMemberRepository;
    private final ProjectRepository projectRepository;
    private final EmployeeInfoService employeeInfoService;

    public List<TeamMemberResponse> getTeamMembers(Long projectId) {
        projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Proje bulunamadı: " + projectId));

        List<ProjectTeamMember> members = teamMemberRepository.findByProjectIdAndActiveTrue(projectId);

        // Her listeleme sırasında Employee Service'ten güncel bilgileri çek ve lokal DB'yi güncelle.
        // Bu sayede geçmişte Employee Service erişilemezken kaydedilmiş "Çalışan #X" / hourlyCost=0
        // gibi eksik satırlar kendi kendine düzelir.
        for (ProjectTeamMember member : members) {
            refreshFromEmployeeService(member);
        }

        return members.stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public TeamMemberResponse addTeamMember(Long projectId, TeamMemberRequest request) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Proje bulunamadı: " + projectId));

        if (teamMemberRepository.existsByProjectIdAndEmployeeIdAndActiveTrue(projectId, request.getEmployeeId())) {
            throw new IllegalStateException("Bu çalışan zaten projede aktif olarak görevli");
        }

        // Önce Employee Service'ten çalışan bilgisini çek — "tek doğru kaynak" buradan.
        Optional<EmployeeInfoService.EmployeeInfo> infoOpt = employeeInfoService.fetchEmployee(request.getEmployeeId());

        String employeeName = resolveEmployeeName(infoOpt, request);
        BigDecimal hourlyCost = infoOpt.map(EmployeeInfoService.EmployeeInfo::getHourlyCost)
                .orElse(BigDecimal.ZERO);
        if (hourlyCost == null) {
            hourlyCost = BigDecimal.ZERO;
        }

        if (infoOpt.isEmpty()) {
            log.warn("Employee Service'ten çalışan bilgisi alınamadı (employeeId={}). " +
                    "Saatlik ücret 0 olarak kaydedilecek, 'Ekip' sayfası açıldığında otomatik yenilenecek.",
                    request.getEmployeeId());
        } else if (!infoOpt.get().hasHourlyCost()) {
            log.warn("Çalışanın maaşı tanımlı değil (employeeId={}). Saatlik ücret 0 kaydedildi.",
                    request.getEmployeeId());
        }

        ProjectTeamMember member = ProjectTeamMember.builder()
                .project(project)
                .employeeId(request.getEmployeeId())
                .employeeName(employeeName)
                .role(request.getRole())
                .hourlyCost(hourlyCost)
                .active(true)
                .build();

        ProjectTeamMember saved = teamMemberRepository.save(member);
        log.info("Ekip üyesi eklendi: {} - Proje: {} - hourlyCost: {}",
                employeeName, project.getProjectNo(), hourlyCost);
        return toResponse(saved);
    }

    public void removeTeamMember(Long memberId) {
        ProjectTeamMember member = teamMemberRepository.findById(memberId)
                .orElseThrow(() -> new ResourceNotFoundException("Ekip üyesi bulunamadı: " + memberId));
        member.setActive(false);
        member.setLeftAt(java.time.LocalDate.now());
        teamMemberRepository.save(member);
        log.info("Ekip üyesi çıkarıldı: {}", member.getEmployeeName());
    }

    /**
     * Bir projedeki tüm aktif ekip üyelerinin isim ve saatlik ücret bilgilerini
     * Employee Service'ten tazeler. Eski "Çalışan #X" / hourlyCost=0 kayıtlarını
     * düzeltmek için elle tetiklenebilir.
     */
    public int refreshAllTeamMembers(Long projectId) {
        projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Proje bulunamadı: " + projectId));

        List<ProjectTeamMember> members = teamMemberRepository.findByProjectIdAndActiveTrue(projectId);
        int updated = 0;
        for (ProjectTeamMember member : members) {
            if (refreshFromEmployeeService(member)) {
                updated++;
            }
        }
        log.info("Proje {} için {} ekip üyesi Employee Service'ten tazelendi", projectId, updated);
        return updated;
    }

    /**
     * Tek bir ekip üyesinin bilgisini Employee Service'ten tazeler.
     * Eğer ad veya saatlik ücret değişirse veritabanına yazar.
     * @return gerçekten güncelleme yapıldıysa true
     */
    private boolean refreshFromEmployeeService(ProjectTeamMember member) {
        Optional<EmployeeInfoService.EmployeeInfo> infoOpt =
                employeeInfoService.fetchEmployee(member.getEmployeeId());
        if (infoOpt.isEmpty()) {
            return false;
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
            log.info("Ekip üyesi bilgileri güncellendi: employeeId={}, name={}, hourlyCost={}",
                    member.getEmployeeId(), member.getEmployeeName(), member.getHourlyCost());
        }
        return changed;
    }

    /**
     * Ekip üyesi adını belirler: önce Employee Service, yoksa istekten gelen ad,
     * o da yoksa "Çalışan #X" fallback.
     */
    private String resolveEmployeeName(Optional<EmployeeInfoService.EmployeeInfo> infoOpt,
                                       TeamMemberRequest request) {
        if (infoOpt.isPresent() && infoOpt.get().hasName()) {
            return infoOpt.get().getFullName();
        }
        if (request.getEmployeeName() != null && !request.getEmployeeName().isBlank()) {
            return request.getEmployeeName();
        }
        return "Çalışan #" + request.getEmployeeId();
    }

    private TeamMemberResponse toResponse(ProjectTeamMember member) {
        return TeamMemberResponse.builder()
                .id(member.getId())
                .projectId(member.getProject().getId())
                .employeeId(member.getEmployeeId())
                .employeeName(member.getEmployeeName())
                .role(member.getRole())
                .hourlyCost(member.getHourlyCost())
                .joinedAt(member.getJoinedAt())
                .leftAt(member.getLeftAt())
                .active(member.getActive())
                .createdAt(member.getCreatedAt())
                .updatedAt(member.getUpdatedAt())
                .build();
    }
}
