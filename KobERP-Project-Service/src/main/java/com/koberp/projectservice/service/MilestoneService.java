package com.koberp.projectservice.service;

import com.koberp.projectservice.dto.MilestoneRequest;
import com.koberp.projectservice.dto.MilestoneResponse;
import com.koberp.projectservice.entity.Milestone;
import com.koberp.projectservice.entity.Project;
import com.koberp.projectservice.exception.ResourceNotFoundException;
import com.koberp.projectservice.repository.MilestoneRepository;
import com.koberp.projectservice.repository.ProjectRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class MilestoneService {

    private final MilestoneRepository milestoneRepository;
    private final ProjectRepository projectRepository;

    public List<MilestoneResponse> getMilestonesByProjectId(Long projectId) {
        projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Proje bulunamadı: " + projectId));

        return milestoneRepository.findByProjectIdOrderBySortOrderAsc(projectId).stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public MilestoneResponse createMilestone(Long projectId, MilestoneRequest request) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Proje bulunamadı: " + projectId));

        Long currentCount = milestoneRepository.countByProjectId(projectId);

        Milestone milestone = Milestone.builder()
                .project(project)
                .name(request.getName())
                .description(request.getDescription())
                .sortOrder(request.getSortOrder() != null ? request.getSortOrder() : currentCount.intValue() + 1)
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .status(request.getStatus() != null ? request.getStatus() : Milestone.MilestoneStatus.NOT_STARTED)
                .build();

        Milestone saved = milestoneRepository.save(milestone);
        log.info("Milestone oluşturuldu: {} - Proje: {}", saved.getName(), project.getProjectNo());
        return toResponse(saved);
    }

    public MilestoneResponse updateMilestone(Long id, MilestoneRequest request) {
        Milestone milestone = milestoneRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Aşama bulunamadı: " + id));

        milestone.setName(request.getName());
        milestone.setDescription(request.getDescription());
        if (request.getSortOrder() != null) milestone.setSortOrder(request.getSortOrder());
        milestone.setStartDate(request.getStartDate());
        milestone.setEndDate(request.getEndDate());
        if (request.getStatus() != null) milestone.setStatus(request.getStatus());

        Milestone saved = milestoneRepository.save(milestone);
        log.info("Milestone güncellendi: {}", saved.getName());
        return toResponse(saved);
    }

    public void deleteMilestone(Long id) {
        Milestone milestone = milestoneRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Aşama bulunamadı: " + id));
        milestoneRepository.delete(milestone);
        log.info("Milestone silindi: {}", milestone.getName());
    }

    private MilestoneResponse toResponse(Milestone milestone) {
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
