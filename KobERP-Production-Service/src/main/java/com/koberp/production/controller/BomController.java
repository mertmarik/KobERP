package com.koberp.production.controller;

import com.koberp.production.dto.BomRequest;
import com.koberp.production.dto.BomResponse;
import com.koberp.production.service.BomService;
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
@RequestMapping("/boms")
@RequiredArgsConstructor
@Tag(name = "BOM", description = "Ürün Ağaçları / Reçete Yönetimi (Bill of Materials)")
@SecurityRequirement(name = "bearerAuth")
public class BomController {

    private static final String DEFAULT_COMPANY = "default";

    private final BomService bomService;

    @GetMapping
    @Operation(summary = "Tüm reçeteleri listele")
    public ResponseEntity<List<BomResponse>> getAllBoms(
            @RequestParam(required = false) String search,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(bomService.searchBoms(search, companyId));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Reçete detayı getir (malzeme kalemleri ve rotalama dahil)")
    public ResponseEntity<BomResponse> getBomById(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(bomService.getBomById(id, companyId));
    }

    @PostMapping
    @Operation(summary = "Yeni reçete oluştur")
    public ResponseEntity<BomResponse> createBom(
            @Valid @RequestBody BomRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(bomService.createBom(request, companyId));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Reçete güncelle")
    public ResponseEntity<BomResponse> updateBom(
            @PathVariable Long id,
            @Valid @RequestBody BomRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(bomService.updateBom(id, request, companyId));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Reçete sil (soft delete)")
    public ResponseEntity<Void> deleteBom(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        bomService.deleteBom(id, companyId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/copy")
    @Operation(summary = "Reçete kopyala (yeni versiyon oluştur)")
    public ResponseEntity<BomResponse> copyBom(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(bomService.copyBom(id, companyId));
    }
}
