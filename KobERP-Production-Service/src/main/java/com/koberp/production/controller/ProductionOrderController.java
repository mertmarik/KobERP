package com.koberp.production.controller;

import com.koberp.production.dto.*;
import com.koberp.production.service.ProductionOrderService;
import com.koberp.production.util.JwtUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/production-orders")
@RequiredArgsConstructor
@Tag(name = "Production Orders", description = "Üretim Emirleri Yönetimi")
@SecurityRequirement(name = "bearerAuth")
public class ProductionOrderController {

    private static final String DEFAULT_COMPANY = "default";

    private final ProductionOrderService productionOrderService;

    @GetMapping
    @Operation(summary = "Tüm üretim emirlerini listele")
    public ResponseEntity<List<ProductionOrderResponse>> getAllProductionOrders(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(productionOrderService.getAllProductionOrders(search, status, companyId));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Üretim emri detayı getir")
    public ResponseEntity<ProductionOrderResponse> getProductionOrderById(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(productionOrderService.getProductionOrderById(id, companyId));
    }

    @PostMapping
    @Operation(summary = "Yeni üretim emri oluştur (BOM'dan otomatik malzeme hesaplama + MRP kontrolü)")
    public ResponseEntity<ProductionOrderResponse> createProductionOrder(
            @Valid @RequestBody ProductionOrderRequest request,
            @AuthenticationPrincipal Jwt jwt,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        String requestedBy = JwtUtils.getOperatorName(jwt);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(productionOrderService.createProductionOrder(request, requestedBy, authHeader, companyId));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Üretim emri güncelle")
    public ResponseEntity<ProductionOrderResponse> updateProductionOrder(
            @PathVariable Long id,
            @Valid @RequestBody ProductionOrderRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(productionOrderService.updateProductionOrder(id, request, companyId));
    }

    @PutMapping("/{id}/status")
    @Operation(summary = "Üretim emri durumu güncelle (COMPLETED yapıldığında stok otomatik güncellenir)")
    public ResponseEntity<ProductionOrderResponse> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody StatusUpdateRequest request,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(productionOrderService.updateStatus(id, request.getStatus(), authHeader, companyId));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Üretim emri sil")
    public ResponseEntity<Void> deleteProductionOrder(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        productionOrderService.deleteProductionOrder(id, companyId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/check-materials")
    @Operation(summary = "Malzeme durumunu kontrol et (WAITING emirler için stok yeterliliği kontrolü)")
    public ResponseEntity<ProductionOrderResponse> checkMaterials(
            @PathVariable Long id,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(productionOrderService.checkMaterials(id, authHeader, companyId));
    }
}
