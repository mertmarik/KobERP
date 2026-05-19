package com.koberp.production.controller;

import com.koberp.production.dto.*;
import com.koberp.production.service.ProductionCostService;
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
@RequestMapping("/production-costs")
@RequiredArgsConstructor
@Tag(name = "Production Costs", description = "Üretim Maliyetlendirme")
@SecurityRequirement(name = "bearerAuth")
public class ProductionCostController {

    private final ProductionCostService productionCostService;

    private static final String DEFAULT_COMPANY = "default";

    @GetMapping("/order/{orderId}")
    @Operation(summary = "Üretim emri bazlı maliyet listesi")
    public ResponseEntity<List<ProductionCostResponse>> getCostsByOrderId(@PathVariable Long orderId) {
        return ResponseEntity.ok(productionCostService.getCostsByOrderId(orderId));
    }

    @GetMapping("/order/{orderId}/summary")
    @Operation(summary = "Üretim emri maliyet özeti (toplam, birim maliyet)")
    public ResponseEntity<ProductionCostSummaryResponse> getCostSummary(@PathVariable Long orderId) {
        return ResponseEntity.ok(productionCostService.getCostSummary(orderId));
    }

    @PostMapping
    @Operation(summary = "Manuel maliyet kaydı ekle")
    public ResponseEntity<ProductionCostResponse> addCost(
            @Valid @RequestBody ProductionCostRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(productionCostService.addCost(request));
    }

    @PostMapping("/order/{orderId}/calculate")
    @Operation(summary = "Malzeme ve işçilik maliyetlerini otomatik hesapla")
    public ResponseEntity<ProductionCostSummaryResponse> calculateCosts(
            @PathVariable Long orderId,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        productionCostService.calculateMaterialCosts(orderId, authHeader, companyId);
        return ResponseEntity.ok(productionCostService.getCostSummary(orderId));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Maliyet kaydı sil")
    public ResponseEntity<Void> deleteCost(@PathVariable Long id) {
        productionCostService.deleteCost(id);
        return ResponseEntity.noContent().build();
    }
}
