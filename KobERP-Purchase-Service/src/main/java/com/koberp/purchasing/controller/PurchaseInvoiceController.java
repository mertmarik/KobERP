package com.koberp.purchasing.controller;

import com.koberp.purchasing.dto.PurchaseInvoiceRequest;
import com.koberp.purchasing.dto.PurchaseInvoiceResponse;
import com.koberp.purchasing.service.PurchaseInvoiceService;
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
@RequestMapping("/api/purchase-invoices")
@RequiredArgsConstructor
@Tag(name = "Purchase Invoices", description = "Purchase invoice management endpoints")
@SecurityRequirement(name = "bearer-jwt")
public class PurchaseInvoiceController {

    private static final String DEFAULT_COMPANY = "default";
    private final PurchaseInvoiceService purchaseInvoiceService;

    @PostMapping
    @Operation(summary = "Create a new purchase invoice")
    public ResponseEntity<PurchaseInvoiceResponse> createPurchaseInvoice(
            @Valid @RequestBody PurchaseInvoiceRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        PurchaseInvoiceResponse response = purchaseInvoiceService.createPurchaseInvoice(request, companyId);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @GetMapping
    @Operation(summary = "Get all purchase invoices with optional filters")
    public ResponseEntity<List<PurchaseInvoiceResponse>> getAllPurchaseInvoices(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long supplierId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        List<PurchaseInvoiceResponse> invoices = purchaseInvoiceService.getAllPurchaseInvoices(
                search, supplierId, startDate, endDate, companyId);
        return ResponseEntity.ok(invoices);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get purchase invoice by ID")
    public ResponseEntity<PurchaseInvoiceResponse> getPurchaseInvoiceById(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        PurchaseInvoiceResponse response = purchaseInvoiceService.getPurchaseInvoiceById(id, companyId);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update purchase invoice")
    public ResponseEntity<PurchaseInvoiceResponse> updatePurchaseInvoice(
            @PathVariable Long id,
            @Valid @RequestBody PurchaseInvoiceRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        PurchaseInvoiceResponse response = purchaseInvoiceService.updatePurchaseInvoice(id, request, companyId);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}/match")
    @Operation(summary = "Re-match purchase invoice with purchase order")
    public ResponseEntity<PurchaseInvoiceResponse> matchInvoice(@PathVariable Long id) {
        PurchaseInvoiceResponse response = purchaseInvoiceService.matchInvoice(id);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete purchase invoice")
    public ResponseEntity<Void> deletePurchaseInvoice(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        purchaseInvoiceService.deletePurchaseInvoice(id, companyId);
        return ResponseEntity.noContent().build();
    }
}
