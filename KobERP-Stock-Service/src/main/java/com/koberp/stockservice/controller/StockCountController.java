package com.koberp.stockservice.controller;

import com.koberp.stockservice.dto.*;
import com.koberp.stockservice.entity.CountStatus;
import com.koberp.stockservice.service.StockCountService;
import com.koberp.stockservice.util.JwtUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/stock-counts")
@RequiredArgsConstructor
@Slf4j
public class StockCountController {

    private final StockCountService stockCountService;
    private static final String DEFAULT_COMPANY = "default";

    @GetMapping
    public ResponseEntity<PagedResponse<StockCountResponse>> getCounts(
            @RequestParam(required = false) CountStatus status,
            @RequestParam(required = false) String warehouse,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {

        log.info("GET request received for stock counts");
        PagedResponse<StockCountResponse> response = stockCountService.getCounts(
                status, warehouse, startDate, endDate, page, size, companyId);
        return ResponseEntity.ok(response);
    }

    @PostMapping
    public ResponseEntity<StockCountResponse> createCount(
            @Valid @RequestBody StockCountRequest request,
            @AuthenticationPrincipal Jwt jwt,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {

        log.info("POST request received to create stock count");
        String operatorName = JwtUtils.getOperatorName(jwt);
        StockCountResponse response = stockCountService.createCount(request, operatorName, companyId);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<StockCountDetailResponse> getCountDetail(@PathVariable Long id) {
        log.info("GET request received for stock count detail with id: {}", id);
        StockCountDetailResponse response = stockCountService.getCountDetail(id);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/items")
    public ResponseEntity<StockCountDetailResponse> addCountItems(
            @PathVariable Long id,
            @Valid @RequestBody StockCountItemRequest request) {

        log.info("POST request received to add items to stock count id: {}", id);
        StockCountDetailResponse response = stockCountService.addCountItems(id, request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/complete")
    public ResponseEntity<StockCountCompleteResponse> completeCount(
            @PathVariable Long id,
            @Valid @RequestBody StockCountCompleteRequest request,
            @AuthenticationPrincipal Jwt jwt) {

        log.info("POST request received to complete stock count id: {}", id);
        String operatorName = JwtUtils.getOperatorName(jwt);
        StockCountCompleteResponse response = stockCountService.completeCount(id, request, operatorName);
        return ResponseEntity.ok(response);
    }
}
