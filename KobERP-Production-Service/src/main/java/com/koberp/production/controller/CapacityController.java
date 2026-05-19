package com.koberp.production.controller;

import com.koberp.production.dto.CapacityCheckResponse;
import com.koberp.production.service.CapacityService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/capacity")
@RequiredArgsConstructor
@Tag(name = "Capacity", description = "Kapasite Planlama")
@SecurityRequirement(name = "bearerAuth")
public class CapacityController {

    private final CapacityService capacityService;

    @GetMapping("/check/{productionOrderId}")
    @Operation(summary = "Üretim emri için kapasite kontrolü (istasyon bazlı yük analizi)")
    public ResponseEntity<CapacityCheckResponse> checkCapacity(@PathVariable Long productionOrderId) {
        return ResponseEntity.ok(capacityService.checkCapacity(productionOrderId));
    }
}
