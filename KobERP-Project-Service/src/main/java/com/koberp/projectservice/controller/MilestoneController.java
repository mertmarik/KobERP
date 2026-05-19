package com.koberp.projectservice.controller;

import com.koberp.projectservice.dto.MilestoneRequest;
import com.koberp.projectservice.dto.MilestoneResponse;
import com.koberp.projectservice.service.MilestoneService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/projects/{projectId}/milestones")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Tag(name = "Kilometre Taşları", description = "Proje aşama (milestone) yönetimi API'leri")
public class MilestoneController {

    private final MilestoneService milestoneService;

    @GetMapping
    @Operation(summary = "Projenin aşamalarını listele")
    public ResponseEntity<List<MilestoneResponse>> getMilestones(@PathVariable Long projectId) {
        return ResponseEntity.ok(milestoneService.getMilestonesByProjectId(projectId));
    }

    @PostMapping
    @Operation(summary = "Projeye yeni aşama ekle")
    public ResponseEntity<MilestoneResponse> createMilestone(
            @PathVariable Long projectId,
            @Valid @RequestBody MilestoneRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(milestoneService.createMilestone(projectId, request));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Aşamayı güncelle")
    public ResponseEntity<MilestoneResponse> updateMilestone(
            @PathVariable Long projectId,
            @PathVariable Long id,
            @Valid @RequestBody MilestoneRequest request) {
        return ResponseEntity.ok(milestoneService.updateMilestone(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Aşamayı sil")
    public ResponseEntity<Void> deleteMilestone(@PathVariable Long projectId, @PathVariable Long id) {
        milestoneService.deleteMilestone(id);
        return ResponseEntity.noContent().build();
    }
}
