package com.koberp.production.controller;

import com.koberp.production.dto.WorkstationRequest;
import com.koberp.production.dto.WorkstationResponse;
import com.koberp.production.service.WorkstationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/workstations")
@RequiredArgsConstructor
@Tag(name = "Workstations", description = "İş İstasyonları Yönetimi")
@SecurityRequirement(name = "bearerAuth")
public class WorkstationController {

    private static final String DEFAULT_COMPANY = "default";

    private final WorkstationService workstationService;

    @GetMapping
    @Operation(summary = "Tüm iş istasyonlarını listele")
    public ResponseEntity<List<WorkstationResponse>> getAllWorkstations(
            @RequestParam(required = false) String search,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(workstationService.searchWorkstations(search, companyId));
    }

    @GetMapping("/{id}")
    @Operation(summary = "İş istasyonu detayı getir")
    public ResponseEntity<WorkstationResponse> getWorkstationById(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(workstationService.getWorkstationById(id, companyId));
    }

    @PostMapping
    @Operation(summary = "Yeni iş istasyonu oluştur")
    public ResponseEntity<WorkstationResponse> createWorkstation(
            @Valid @RequestBody WorkstationRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(workstationService.createWorkstation(request, companyId));
    }

    @PutMapping("/{id}")
    @Operation(summary = "İş istasyonu güncelle")
    public ResponseEntity<WorkstationResponse> updateWorkstation(
            @PathVariable Long id,
            @Valid @RequestBody WorkstationRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(workstationService.updateWorkstation(id, request, companyId));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "İş istasyonu sil (soft delete)")
    public ResponseEntity<Void> deleteWorkstation(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        workstationService.deleteWorkstation(id, companyId);
        return ResponseEntity.noContent().build();
    }
}
