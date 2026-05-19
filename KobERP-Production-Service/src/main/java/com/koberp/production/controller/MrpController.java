package com.koberp.production.controller;

import com.koberp.production.dto.MrpAnalysisResponse;
import com.koberp.production.service.MrpService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/mrp")
@RequiredArgsConstructor
@Tag(name = "MRP", description = "Malzeme İhtiyaç Planlaması (Material Requirements Planning)")
@SecurityRequirement(name = "bearerAuth")
public class MrpController {

    private final MrpService mrpService;

    private static final String DEFAULT_COMPANY = "default";

    @PostMapping("/analyze/{productionOrderId}")
    @Operation(summary = "Malzeme ihtiyaç analizi çalıştır (eksik malzeme varsa otomatik satın alma talebi oluşturur)")
    public ResponseEntity<MrpAnalysisResponse> analyzeRequirements(
            @PathVariable Long productionOrderId,
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(mrpService.analyzeRequirements(productionOrderId, authHeader, companyId));
    }
}
