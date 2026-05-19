package com.koberp.stockservice.controller;

import com.koberp.stockservice.dto.*;
import com.koberp.stockservice.entity.MovementType;
import com.koberp.stockservice.service.StockMovementService;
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

import java.time.LocalDateTime;

@RestController
@RequestMapping("/stock-movements")
@RequiredArgsConstructor
@Slf4j
public class StockMovementController {

    private final StockMovementService stockMovementService;
    private static final String DEFAULT_COMPANY = "default";

    @GetMapping
    public ResponseEntity<PagedResponse<StockMovementResponse>> getMovements(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) MovementType movementType,
            @RequestParam(required = false) String stockCode,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String sort,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {

        log.info("GET request received for stock movements");
        PagedResponse<StockMovementResponse> response = stockMovementService.getMovements(
                search, movementType, stockCode, startDate, endDate, page, size, sort, companyId);
        return ResponseEntity.ok(response);
    }

    @PostMapping
    public ResponseEntity<StockMovementResponse> createMovement(
            @Valid @RequestBody StockMovementRequest request,
            @AuthenticationPrincipal Jwt jwt,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {

        log.info("POST request received to create stock movement");
        String operatorName = JwtUtils.getOperatorName(jwt);
        StockMovementResponse response = stockMovementService.createMovement(request, operatorName, companyId);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/summary")
    public ResponseEntity<StockMovementSummaryResponse> getMovementSummary(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate) {

        log.info("GET request received for stock movement summary");
        StockMovementSummaryResponse response = stockMovementService.getMovementSummary(startDate, endDate);
        return ResponseEntity.ok(response);
    }
}
