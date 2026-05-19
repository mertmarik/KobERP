package com.koberp.purchasing.controller;

import com.koberp.purchasing.dto.PurchaseOrderRequest;
import com.koberp.purchasing.dto.PurchaseOrderResponse;
import com.koberp.purchasing.dto.StatusUpdateRequest;
import com.koberp.purchasing.service.PurchaseOrderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/purchase-orders")
@RequiredArgsConstructor
@Tag(name = "Purchase Orders", description = "Purchase order management endpoints")
@SecurityRequirement(name = "bearer-jwt")
public class PurchaseOrderController {

    private static final String DEFAULT_COMPANY = "default";
    private final PurchaseOrderService purchaseOrderService;

    @PostMapping
    @Operation(summary = "Create a new purchase order")
    public ResponseEntity<PurchaseOrderResponse> createPurchaseOrder(
            @Valid @RequestBody PurchaseOrderRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        PurchaseOrderResponse response = purchaseOrderService.createPurchaseOrder(request, companyId);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @GetMapping
    @Operation(summary = "Get all purchase orders with optional filters")
    public ResponseEntity<List<PurchaseOrderResponse>> getAllPurchaseOrders(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long supplierId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        List<PurchaseOrderResponse> orders = purchaseOrderService.getAllPurchaseOrders(
                search, status, supplierId, startDate, endDate, companyId);
        return ResponseEntity.ok(orders);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get purchase order by ID")
    public ResponseEntity<PurchaseOrderResponse> getPurchaseOrderById(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        PurchaseOrderResponse response = purchaseOrderService.getPurchaseOrderById(id, companyId);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update purchase order")
    public ResponseEntity<PurchaseOrderResponse> updatePurchaseOrder(
            @PathVariable Long id,
            @Valid @RequestBody PurchaseOrderRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        PurchaseOrderResponse response = purchaseOrderService.updatePurchaseOrder(id, request, companyId);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}/status")
    @Operation(summary = "Update purchase order status")
    public ResponseEntity<PurchaseOrderResponse> updatePurchaseOrderStatus(
            @PathVariable Long id,
            @Valid @RequestBody StatusUpdateRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        PurchaseOrderResponse response = purchaseOrderService.updatePurchaseOrderStatus(id, request.getStatus(), companyId);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete purchase order")
    public ResponseEntity<Void> deletePurchaseOrder(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        purchaseOrderService.deletePurchaseOrder(id, companyId);
        return ResponseEntity.noContent().build();
    }
}
