package com.koberp.expense.service;

import com.koberp.expense.dto.ProjectRequest;
import com.koberp.expense.dto.ProjectResponse;
import com.koberp.expense.entity.Project;
import com.koberp.expense.exception.ResourceNotFoundException;
import com.koberp.expense.repository.ProjectRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ProjectService {

    private final ProjectRepository projectRepository;

    public List<ProjectResponse> getActiveProjects(String companyId) {
        return projectRepository.findByIsActiveTrueAndCompanyIdOrderByNameAsc(companyId)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    public List<ProjectResponse> getAllProjects() {
        return projectRepository.findAll()
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    public ProjectResponse getProjectById(Long id) {
        return toResponse(projectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Proje bulunamadı: " + id)));
    }

    @Transactional
    public ProjectResponse createProject(ProjectRequest request, String companyId) {
        if (projectRepository.existsByCodeAndCompanyId(request.getCode(), companyId)) {
            throw new IllegalArgumentException("Bu proje kodu zaten kullanılıyor: " + request.getCode());
        }
        Project project = new Project();
        project.setCompanyId(companyId);
        project.setCode(request.getCode());
        project.setName(request.getName());
        project.setDescription(request.getDescription());
        project.setDepartmentId(request.getDepartmentId());
        project.setIsActive(true);
        return toResponse(projectRepository.save(project));
    }

    @Transactional
    public ProjectResponse updateProject(Long id, ProjectRequest request, String companyId) {
        Project project = projectRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Proje bulunamadı: " + id));
        project.setCode(request.getCode());
        project.setName(request.getName());
        project.setDescription(request.getDescription());
        project.setDepartmentId(request.getDepartmentId());
        return toResponse(projectRepository.save(project));
    }

    @Transactional
    public void deleteProject(Long id, String companyId) {
        Project project = projectRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Proje bulunamadı: " + id));
        project.setIsActive(false);
        projectRepository.save(project);
    }

    private ProjectResponse toResponse(Project p) {
        ProjectResponse r = new ProjectResponse();
        r.setId(p.getId());
        r.setCode(p.getCode());
        r.setName(p.getName());
        r.setDescription(p.getDescription());
        r.setDepartmentId(p.getDepartmentId());
        r.setIsActive(p.getIsActive());
        r.setCreatedAt(p.getCreatedAt());
        return r;
    }
}
