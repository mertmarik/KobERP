package com.koberp.stockservice.controller;

import com.koberp.stockservice.dto.StockItemRequest;
import com.koberp.stockservice.dto.StockItemResponse;
import com.koberp.stockservice.dto.StockQuantityUpdateRequest;
import com.koberp.stockservice.service.StockItemService;
import com.koberp.stockservice.util.JwtUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/stock-items")
@RequiredArgsConstructor
@Slf4j
public class StockItemController {

    private static final String DEFAULT_COMPANY = "default";
    private final StockItemService stockItemService;

    @GetMapping
    public ResponseEntity<List<StockItemResponse>> getAllStockItems(
            @RequestParam(required = false) String productType,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        log.info("GET request received for all stock items, productType={}", productType);
        List<StockItemResponse> stockItems;
        if (productType != null && !productType.isBlank()) {
            stockItems = stockItemService.getByProductType(productType, companyId);
        } else {
            stockItems = stockItemService.getAllActiveStockItems(companyId);
        }
        return ResponseEntity.ok(stockItems);
    }

    @GetMapping("/{id}")
    public ResponseEntity<StockItemResponse> getStockItemById(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        log.info("GET request received for stock item with id: {}", id);
        StockItemResponse stockItem = stockItemService.getStockItemById(id, companyId);
        return ResponseEntity.ok(stockItem);
    }

    @PostMapping
    public ResponseEntity<StockItemResponse> createStockItem(
            @Valid @RequestBody StockItemRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        log.info("POST request received to create stock item");
        StockItemResponse createdItem = stockItemService.createStockItem(request, companyId);
        return ResponseEntity.status(HttpStatus.CREATED).body(createdItem);
    }

    @PutMapping("/{id}")
    public ResponseEntity<StockItemResponse> updateStockItem(
            @PathVariable Long id,
            @Valid @RequestBody StockItemRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        log.info("PUT request received to update stock item with id: {}", id);
        StockItemResponse updatedItem = stockItemService.updateStockItem(id, request, companyId);
        return ResponseEntity.ok(updatedItem);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteStockItem(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        log.info("DELETE request received for stock item with id: {}", id);
        stockItemService.deleteStockItem(id, companyId);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/increase")
    public ResponseEntity<StockItemResponse> increaseStock(
            @PathVariable Long id,
            @Valid @RequestBody StockQuantityUpdateRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        log.info("PATCH request received to increase stock for item id: {}", id);
        String operatorName = JwtUtils.getOperatorName(jwt);
        StockItemResponse updatedItem = stockItemService.increaseStock(id, request, operatorName);
        return ResponseEntity.ok(updatedItem);
    }

    @PatchMapping("/{id}/decrease")
    public ResponseEntity<StockItemResponse> decreaseStock(
            @PathVariable Long id,
            @Valid @RequestBody StockQuantityUpdateRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        log.info("PATCH request received to decrease stock for item id: {}", id);
        String operatorName = JwtUtils.getOperatorName(jwt);
        StockItemResponse updatedItem = stockItemService.decreaseStock(id, request, operatorName);
        return ResponseEntity.ok(updatedItem);
    }

    @GetMapping("/search")
    public ResponseEntity<List<StockItemResponse>> searchByName(
            @RequestParam String name,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        log.info("GET request received to search stock items by name: {}", name);
        List<StockItemResponse> stockItems = stockItemService.searchByName(name, companyId);
        return ResponseEntity.ok(stockItems);
    }

    @GetMapping("/low-stock")
    public ResponseEntity<List<StockItemResponse>> getLowStockItems(
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        log.info("GET request received for low stock items");
        List<StockItemResponse> stockItems = stockItemService.getLowStockItems(companyId);
        return ResponseEntity.ok(stockItems);
    }

    @GetMapping("/over-stock")
    public ResponseEntity<List<StockItemResponse>> getOverStockItems(
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        log.info("GET request received for over stock items");
        List<StockItemResponse> stockItems = stockItemService.getOverStockItems(companyId);
        return ResponseEntity.ok(stockItems);
    }
}
