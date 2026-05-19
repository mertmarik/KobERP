package com.koberp.qualityservice.controller;

import com.koberp.qualityservice.dto.*;
import com.koberp.qualityservice.entity.enums.DofSeverity;
import com.koberp.qualityservice.entity.enums.DofStatus;
import com.koberp.qualityservice.entity.enums.DofType;
import com.koberp.qualityservice.service.DofService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/qms/dof")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "DÖF Yönetimi", description = "Düzenleyici ve Önleyici Faaliyetler (CAPA)")
@SecurityRequirement(name = "bearerAuth")
public class DofController {

    private static final String DEFAULT_COMPANY = "default";

    private final DofService dofService;

    @PostMapping
    @Operation(summary = "Yeni DÖF kaydı oluştur")
    public ResponseEntity<DofRecordResponse> createDof(
            @RequestBody @Valid DofRecordRequest request,
            @AuthenticationPrincipal Jwt jwt,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(dofService.createDof(request, jwt.getSubject(), companyId));
    }

    @GetMapping
    @Operation(summary = "DÖF listesi (filtreli)")
    public ResponseEntity<List<DofRecordResponse>> getDofs(
            @RequestParam(required = false) DofStatus status,
            @RequestParam(required = false) DofSeverity severity,
            @RequestParam(required = false) DofType dofType,
            @RequestParam(required = false) String department,
            @RequestParam(required = false) String search,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(dofService.getDofs(status, severity, dofType, department, search, companyId));
    }

    @GetMapping("/stats")
    @Operation(summary = "QMS istatistikleri")
    public ResponseEntity<QmsStatsResponse> getStats() {
        return ResponseEntity.ok(dofService.getStats());
    }

    @GetMapping("/{id}")
    @Operation(summary = "DÖF detayı (görevler dahil)")
    public ResponseEntity<DofRecordResponse> getDof(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(dofService.getDof(id, companyId));
    }

    @PutMapping("/{id}")
    @Operation(summary = "DÖF kaydını güncelle")
    public ResponseEntity<DofRecordResponse> updateDof(
            @PathVariable Long id,
            @RequestBody @Valid DofRecordRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(dofService.updateDof(id, request, companyId));
    }

    @PutMapping("/{id}/status")
    @Operation(summary = "DÖF durumunu değiştir (ACIK → ANALIZ → AKSIYON → KAPALI)")
    public ResponseEntity<DofRecordResponse> updateStatus(
            @PathVariable Long id,
            @RequestBody @Valid DofStatusUpdateRequest request,
            @AuthenticationPrincipal Jwt jwt,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(dofService.updateStatus(id, request, jwt.getSubject(), companyId));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "DÖF kaydını sil")
    public ResponseEntity<Void> deleteDof(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        dofService.deleteDof(id, companyId);
        return ResponseEntity.noContent().build();
    }

    // ─── TASKS ──────────────────────────────────────────────────────────────────

    @PostMapping("/{dofId}/tasks")
    @Operation(summary = "DÖF'e görev ekle")
    public ResponseEntity<DofTaskResponse> addTask(
            @PathVariable Long dofId,
            @RequestBody @Valid DofTaskRequest request,
            @AuthenticationPrincipal Jwt jwt,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(dofService.addTask(dofId, request, jwt.getSubject(), companyId));
    }

    @GetMapping("/{dofId}/tasks")
    @Operation(summary = "DÖF görev listesi")
    public ResponseEntity<List<DofTaskResponse>> getTasks(
            @PathVariable Long dofId,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(dofService.getTasks(dofId, companyId));
    }

    @PutMapping("/{dofId}/tasks/{taskId}")
    @Operation(summary = "Görevi güncelle")
    public ResponseEntity<DofTaskResponse> updateTask(
            @PathVariable Long dofId,
            @PathVariable Long taskId,
            @RequestBody @Valid DofTaskRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(dofService.updateTask(dofId, taskId, request, companyId));
    }

    @PutMapping("/{dofId}/tasks/{taskId}/complete")
    @Operation(summary = "Görevi tamamla")
    public ResponseEntity<DofTaskResponse> completeTask(
            @PathVariable Long dofId,
            @PathVariable Long taskId,
            @AuthenticationPrincipal Jwt jwt,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(dofService.completeTask(dofId, taskId, jwt.getSubject(), companyId));
    }

    @DeleteMapping("/{dofId}/tasks/{taskId}")
    @Operation(summary = "Görevi sil")
    public ResponseEntity<Void> deleteTask(
            @PathVariable Long dofId,
            @PathVariable Long taskId,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        dofService.deleteTask(dofId, taskId, companyId);
        return ResponseEntity.noContent().build();
    }
}
