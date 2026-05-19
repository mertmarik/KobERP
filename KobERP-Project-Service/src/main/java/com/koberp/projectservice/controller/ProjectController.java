package com.koberp.projectservice.controller;

import com.koberp.projectservice.dto.*;
import com.koberp.projectservice.entity.Project;
import com.koberp.projectservice.service.ProjectService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/projects")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Tag(name = "Proje Yönetimi", description = "Proje CRUD ve dashboard API'leri")
public class ProjectController {

    private static final String DEFAULT_COMPANY = "default";

    private final ProjectService projectService;

    @GetMapping
    @Operation(summary = "Tüm projeleri listele")
    public ResponseEntity<List<ProjectResponse>> getAllProjects(
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(projectService.getAllProjects(companyId));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Proje detayı getir")
    public ResponseEntity<ProjectResponse> getProjectById(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(projectService.getProjectById(id, companyId));
    }

    @PostMapping
    @Operation(summary = "Yeni proje oluştur")
    public ResponseEntity<ProjectResponse> createProject(
            @Valid @RequestBody ProjectRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(projectService.createProject(request, companyId));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Projeyi güncelle")
    public ResponseEntity<ProjectResponse> updateProject(
            @PathVariable Long id,
            @Valid @RequestBody ProjectRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(projectService.updateProject(id, request, companyId));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Projeyi sil")
    public ResponseEntity<Void> deleteProject(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        projectService.deleteProject(id, companyId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/search")
    @Operation(summary = "Proje ara (başlık, müşteri, proje no)")
    public ResponseEntity<List<ProjectResponse>> searchProjects(
            @RequestParam String q,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(projectService.searchProjects(q, companyId));
    }

    @GetMapping("/status/{status}")
    @Operation(summary = "Duruma göre projeleri filtrele")
    public ResponseEntity<List<ProjectResponse>> getProjectsByStatus(
            @PathVariable Project.ProjectStatus status,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(projectService.getProjectsByStatus(status, companyId));
    }

    @GetMapping("/manager/{managerId}")
    @Operation(summary = "Yöneticiye göre projeleri filtrele")
    public ResponseEntity<List<ProjectResponse>> getProjectsByManager(
            @PathVariable Long managerId,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(projectService.getProjectsByManager(managerId, companyId));
    }

    @GetMapping("/{id}/dashboard")
    @Operation(summary = "Proje kârlılık dashboard verilerini getir")
    public ResponseEntity<ProjectDashboardResponse> getProjectDashboard(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(projectService.getProjectDashboard(id, companyId));
    }
}
