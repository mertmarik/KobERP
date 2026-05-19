package com.koberp.purchasing.controller;

import com.koberp.purchasing.dto.PurchaseRequestRequest;
import com.koberp.purchasing.dto.PurchaseRequestResponse;
import com.koberp.purchasing.dto.StatusUpdateRequest;
import com.koberp.purchasing.service.PurchaseRequestService;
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
@RequestMapping("/api/purchase-requests")
@RequiredArgsConstructor
@Tag(name = "Purchase Requests", description = "Purchase request management endpoints")
@SecurityRequirement(name = "bearer-jwt")
public class PurchaseRequestController {

    private static final String DEFAULT_COMPANY = "default";
    private final PurchaseRequestService purchaseRequestService;

    @PostMapping
    @Operation(summary = "Create a new purchase request")
    public ResponseEntity<PurchaseRequestResponse> createPurchaseRequest(
            @Valid @RequestBody PurchaseRequestRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        PurchaseRequestResponse response = purchaseRequestService.createPurchaseRequest(request, companyId);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @GetMapping
    @Operation(summary = "Get all purchase requests with optional filters")
    public ResponseEntity<List<PurchaseRequestResponse>> getAllPurchaseRequests(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String department,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        List<PurchaseRequestResponse> requests = purchaseRequestService.getAllPurchaseRequests(
                search, status, department, companyId);
        return ResponseEntity.ok(requests);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get purchase request by ID")
    public ResponseEntity<PurchaseRequestResponse> getPurchaseRequestById(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        PurchaseRequestResponse response = purchaseRequestService.getPurchaseRequestById(id, companyId);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update purchase request")
    public ResponseEntity<PurchaseRequestResponse> updatePurchaseRequest(
            @PathVariable Long id,
            @Valid @RequestBody PurchaseRequestRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        PurchaseRequestResponse response = purchaseRequestService.updatePurchaseRequest(id, request, companyId);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}/status")
    @Operation(summary = "Update purchase request status")
    public ResponseEntity<PurchaseRequestResponse> updatePurchaseRequestStatus(
            @PathVariable Long id,
            @Valid @RequestBody StatusUpdateRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        PurchaseRequestResponse response = purchaseRequestService.updatePurchaseRequestStatus(id, request.getStatus(), companyId);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete purchase request")
    public ResponseEntity<Void> deletePurchaseRequest(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        purchaseRequestService.deletePurchaseRequest(id, companyId);
        return ResponseEntity.noContent().build();
    }
}
