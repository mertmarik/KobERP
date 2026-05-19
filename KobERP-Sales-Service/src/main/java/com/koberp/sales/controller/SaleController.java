package com.koberp.sales.controller;

import com.koberp.sales.dto.SaleRequest;
import com.koberp.sales.dto.SaleResponse;
import com.koberp.sales.repository.SaleRepository;
import com.koberp.sales.service.SaleService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.repository.query.Param;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/sales")
@RequiredArgsConstructor
@Tag(name = "Sales", description = "Sales management endpoints")
@SecurityRequirement(name = "bearer-jwt")
public class SaleController {

    private static final String DEFAULT_COMPANY = "default";
    private final SaleService saleService;
    private final SaleRepository saleRepository;

    @PostMapping
    @Operation(summary = "Create a new sale", description = "Creates a new sale and updates stock quantity")
    public ResponseEntity<SaleResponse> createSale(
            @Valid @RequestBody SaleRequest request,
            @AuthenticationPrincipal Jwt jwt,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        String bearerToken = jwt != null ? "Bearer " + jwt.getTokenValue() : null;
        SaleResponse response = saleService.createSale(request, bearerToken, companyId);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @GetMapping
    @Operation(summary = "Get all sales", description = "Retrieves all sales records")
    public ResponseEntity<List<SaleResponse>> getAllSales(
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        List<SaleResponse> sales = saleService.getAllSales(companyId);
        return ResponseEntity.ok(sales);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get sale by ID", description = "Retrieves a specific sale by its ID")
    public ResponseEntity<SaleResponse> getSaleById(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        SaleResponse response = saleService.getSaleById(id, companyId);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update sale", description = "Updates an existing sale and adjusts stock accordingly")
    public ResponseEntity<SaleResponse> updateSale(
            @PathVariable Long id,
            @Valid @RequestBody SaleRequest request,
            @AuthenticationPrincipal Jwt jwt,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        String bearerToken = jwt != null ? "Bearer " + jwt.getTokenValue() : null;
        SaleResponse response = saleService.updateSale(id, request, bearerToken, companyId);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete sale", description = "Deletes a sale and restores stock quantity")
    public ResponseEntity<Void> deleteSale(
            @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        String bearerToken = jwt != null ? "Bearer " + jwt.getTokenValue() : null;
        saleService.deleteSale(id, bearerToken, companyId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/summary")
    @Operation(summary = "Get sales summary", description = "Returns total revenue and profit")
    public ResponseEntity<Map<String, Object>> getSummary(
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        BigDecimal totalRevenue = saleRepository.getTotalRevenue(companyId);
        BigDecimal totalProfit = saleRepository.getTotalProfit(companyId);
        long totalSales = saleRepository.findByCompanyId(companyId).size();

        Map<String, Object> summary = new HashMap<>();
        summary.put("totalRevenue", totalRevenue);
        summary.put("totalProfit", totalProfit);
        summary.put("totalSales", totalSales);
        return ResponseEntity.ok(summary);
    }

    @GetMapping("/monthly-revenue")
    @Operation(summary = "Get monthly revenue", description = "Returns monthly revenue breakdown")
    public ResponseEntity<List<Map<String, Object>>> getMonthlyRevenue(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        List<Object[]> rows = saleRepository.getMonthlyRevenue(startDate, companyId);
        List<Map<String, Object>> result = rows.stream().map(row -> {
            Map<String, Object> m = new HashMap<>();
            m.put("month", row[0]);
            m.put("revenue", row[1]);
            return m;
        }).toList();
        return ResponseEntity.ok(result);
    }
}

