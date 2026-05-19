package com.koberp.production.service;

import com.koberp.production.dto.*;
import com.koberp.production.entity.*;
import com.koberp.production.exception.ResourceNotFoundException;
import com.koberp.production.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.Year;
import java.util.*;
import java.util.stream.Collectors;

import org.springframework.core.ParameterizedTypeReference;

@Service
@RequiredArgsConstructor
@Slf4j
public class ProductionOrderService {

    private final ProductionOrderRepository productionOrderRepository;
    private final BomRepository bomRepository;
    private final RestTemplate restTemplate;
    private final CapacityService capacityService;

    @Value("${services.stock.url}")
    private String stockServiceUrl;

    @Value("${services.purchase.url}")
    private String purchaseServiceUrl;

    @Transactional(readOnly = true)
    public List<ProductionOrderResponse> getAllProductionOrders(String search, String status, String companyId) {
        List<ProductionOrder> orders;

        if (search != null && !search.isBlank()) {
            orders = productionOrderRepository.searchByOrderNoOrProductNameAndCompanyId(search, companyId);
        } else if (status != null && !status.isBlank()) {
            try {
                ProductionOrderStatus s = ProductionOrderStatus.valueOf(status);
                orders = productionOrderRepository.findByStatusAndCompanyId(s, companyId);
            } catch (IllegalArgumentException e) {
                orders = productionOrderRepository.findAllByCompanyId(companyId);
            }
        } else {
            orders = productionOrderRepository.findAllByCompanyId(companyId);
        }

        return orders.stream()
                .sorted(Comparator.comparing(ProductionOrder::getCreatedAt).reversed())
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ProductionOrderResponse getProductionOrderById(Long id, String companyId) {
        ProductionOrder order = productionOrderRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Production order not found with id: " + id));
        return mapToResponse(order);
    }

    @Transactional
    public ProductionOrderResponse createProductionOrder(ProductionOrderRequest request, String requestedBy, String companyId) {
        return createProductionOrder(request, requestedBy, null, companyId);
    }

    @Transactional
    public ProductionOrderResponse createProductionOrder(ProductionOrderRequest request, String requestedBy, String token, String companyId) {
        Bom bom = bomRepository.findById(request.getBomId())
                .orElseThrow(() -> new ResourceNotFoundException("BOM not found with id: " + request.getBomId()));

        if (!Boolean.TRUE.equals(bom.getIsActive())) {
            throw new IllegalArgumentException("BOM is not active: " + bom.getBomCode());
        }

        // Generate order number: URT-YYYY-XXXX
        String prefix = "URT-" + Year.now().getValue() + "-";
        int maxSeq = productionOrderRepository.findMaxSequenceByPrefix(prefix);
        String orderNo = prefix + String.format("%04d", maxSeq + 1);

        ProductionOrder order = ProductionOrder.builder()
                .orderNo(orderNo)
                .companyId(companyId)
                .bomId(bom.getId())
                .bomCode(bom.getBomCode())
                .productStockItemId(bom.getProductStockItemId())
                .productName(bom.getProductName())
                .quantity(request.getQuantity())
                .status(ProductionOrderStatus.PLANNED)
                .plannedStartDate(request.getPlannedStartDate())
                .plannedEndDate(request.getPlannedEndDate())
                .requestedBy(requestedBy)
                .note(request.getNote())
                .items(new ArrayList<>())
                .build();

        // Calculate required materials from BOM
        BigDecimal multiplier = request.getQuantity().divide(bom.getOutputQuantity(), 4, RoundingMode.HALF_UP);

        for (BomItem bomItem : bom.getItems()) {
            BigDecimal requiredQty = bomItem.getEffectiveQuantity().multiply(multiplier)
                    .setScale(4, RoundingMode.HALF_UP);

            ProductionOrderItem orderItem = ProductionOrderItem.builder()
                    .productionOrder(order)
                    .stockItemId(bomItem.getStockItemId())
                    .stockCode(bomItem.getStockCode())
                    .itemName(bomItem.getItemName())
                    .requiredQuantity(requiredQty)
                    .unit(bomItem.getUnit())
                    .build();
            order.getItems().add(orderItem);
        }

        order = productionOrderRepository.save(order);
        log.info("Created production order: {} for {} x {}", order.getOrderNo(),
                order.getQuantity(), order.getProductName());

        // Auto MRP check: verify material availability
        ProductionOrderResponse response = mapToResponse(order);
        try {
            List<ProductionOrderResponse.MaterialShortage> shortages = checkMaterialAvailability(order, token, companyId);
            if (!shortages.isEmpty()) {
                // Materials are insufficient — set order to WAITING and create purchase request
                order.setStatus(ProductionOrderStatus.WAITING);
                String prNo = autoCreatePurchaseRequest(order, shortages, token);
                if (prNo != null) {
                    order.setPurchaseRequestNo(prNo);
                }
                order = productionOrderRepository.save(order);
                response = mapToResponse(order);
                response.setMaterialShortages(shortages);
            }
        } catch (Exception e) {
            log.warn("Auto MRP check failed for order {}, continuing as PLANNED: {}", order.getOrderNo(), e.getMessage());
        }

        // Auto capacity check
        try {
            CapacityCheckResponse capacityResult = capacityService.checkCapacity(order.getId());
            if (!capacityResult.isCapacitySufficient()) {
                List<String> warnings = capacityResult.getWorkstationLoads().stream()
                        .filter(CapacityCheckResponse.WorkstationLoad::isCapacityExceeded)
                        .map(CapacityCheckResponse.WorkstationLoad::getWarning)
                        .filter(Objects::nonNull)
                        .collect(Collectors.toList());
                response.setCapacityWarnings(warnings);
            }
        } catch (Exception e) {
            log.warn("Auto capacity check failed for order {}: {}", order.getOrderNo(), e.getMessage());
        }

        return response;
    }

    @Transactional
    public ProductionOrderResponse updateProductionOrder(Long id, ProductionOrderRequest request, String companyId) {
        ProductionOrder order = productionOrderRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Production order not found with id: " + id));

        if (order.getStatus() == ProductionOrderStatus.COMPLETED ||
            order.getStatus() == ProductionOrderStatus.CANCELLED) {
            throw new IllegalStateException("Cannot update a " + order.getStatus() + " production order");
        }

        // If BOM changed, recalculate items
        if (!order.getBomId().equals(request.getBomId())) {
            Bom bom = bomRepository.findById(request.getBomId())
                    .orElseThrow(() -> new ResourceNotFoundException("BOM not found with id: " + request.getBomId()));

            order.setBomId(bom.getId());
            order.setBomCode(bom.getBomCode());
            order.setProductStockItemId(bom.getProductStockItemId());
            order.setProductName(bom.getProductName());

            order.getItems().clear();
            BigDecimal multiplier = request.getQuantity().divide(bom.getOutputQuantity(), 4, RoundingMode.HALF_UP);
            for (BomItem bomItem : bom.getItems()) {
                BigDecimal requiredQty = bomItem.getEffectiveQuantity().multiply(multiplier)
                        .setScale(4, RoundingMode.HALF_UP);
                ProductionOrderItem orderItem = ProductionOrderItem.builder()
                        .productionOrder(order)
                        .stockItemId(bomItem.getStockItemId())
                        .stockCode(bomItem.getStockCode())
                        .itemName(bomItem.getItemName())
                        .requiredQuantity(requiredQty)
                        .unit(bomItem.getUnit())
                        .build();
                order.getItems().add(orderItem);
            }
        } else if (!order.getQuantity().equals(request.getQuantity())) {
            // Same BOM but quantity changed — recalculate
            Long currentBomId = order.getBomId();
            Bom bom = bomRepository.findById(currentBomId)
                    .orElseThrow(() -> new ResourceNotFoundException("BOM not found with id: " + currentBomId));
            order.getItems().clear();
            BigDecimal multiplier = request.getQuantity().divide(bom.getOutputQuantity(), 4, RoundingMode.HALF_UP);
            for (BomItem bomItem : bom.getItems()) {
                BigDecimal requiredQty = bomItem.getEffectiveQuantity().multiply(multiplier)
                        .setScale(4, RoundingMode.HALF_UP);
                ProductionOrderItem orderItem = ProductionOrderItem.builder()
                        .productionOrder(order)
                        .stockItemId(bomItem.getStockItemId())
                        .stockCode(bomItem.getStockCode())
                        .itemName(bomItem.getItemName())
                        .requiredQuantity(requiredQty)
                        .unit(bomItem.getUnit())
                        .build();
                order.getItems().add(orderItem);
            }
        }

        order.setQuantity(request.getQuantity());
        order.setPlannedStartDate(request.getPlannedStartDate());
        order.setPlannedEndDate(request.getPlannedEndDate());
        order.setNote(request.getNote());

        order = productionOrderRepository.save(order);
        log.info("Updated production order: {}", order.getOrderNo());
        return mapToResponse(order);
    }

    @Transactional
    public ProductionOrderResponse updateStatus(Long id, String newStatusStr, String token, String companyId) {
        ProductionOrder order = productionOrderRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Production order not found with id: " + id));

        ProductionOrderStatus newStatus;
        try {
            newStatus = ProductionOrderStatus.valueOf(newStatusStr);
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid status: " + newStatusStr +
                    ". Valid values: " + Arrays.toString(ProductionOrderStatus.values()));
        }

        validateStatusTransition(order.getStatus(), newStatus);

        // Set actual dates based on status changes
        if (newStatus == ProductionOrderStatus.IN_PROGRESS && order.getActualStartDate() == null) {
            order.setActualStartDate(LocalDate.now());
        }
        if (newStatus == ProductionOrderStatus.COMPLETED) {
            order.setActualEndDate(LocalDate.now());
            // Execute stock movements
            executeStockMovements(order, token, companyId);
        }

        order.setStatus(newStatus);
        order = productionOrderRepository.save(order);
        log.info("Production order {} status changed to {}", order.getOrderNo(), newStatus);
        return mapToResponse(order);
    }

    @Transactional
    public void deleteProductionOrder(Long id, String companyId) {
        ProductionOrder order = productionOrderRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Production order not found with id: " + id));

        if (order.getStatus() == ProductionOrderStatus.IN_PROGRESS ||
            order.getStatus() == ProductionOrderStatus.COMPLETED) {
            throw new IllegalStateException("Cannot delete a production order with status: " + order.getStatus());
        }

        productionOrderRepository.delete(order);
        log.info("Deleted production order: {}", order.getOrderNo());
    }

    private void validateStatusTransition(ProductionOrderStatus current, ProductionOrderStatus target) {
        Map<ProductionOrderStatus, Set<ProductionOrderStatus>> allowedTransitions = Map.of(
                ProductionOrderStatus.PLANNED, Set.of(ProductionOrderStatus.WAITING, ProductionOrderStatus.CANCELLED),
                ProductionOrderStatus.WAITING, Set.of(ProductionOrderStatus.IN_PROGRESS, ProductionOrderStatus.CANCELLED),
                ProductionOrderStatus.IN_PROGRESS, Set.of(ProductionOrderStatus.COMPLETED, ProductionOrderStatus.CANCELLED),
                ProductionOrderStatus.COMPLETED, Set.of(),
                ProductionOrderStatus.CANCELLED, Set.of()
        );

        Set<ProductionOrderStatus> allowed = allowedTransitions.getOrDefault(current, Set.of());
        if (!allowed.contains(target)) {
            throw new IllegalStateException(
                    String.format("Cannot transition from %s to %s. Allowed: %s", current, target, allowed));
        }
    }

    private void executeStockMovements(ProductionOrder order, String token, String companyId) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        if (token != null) {
            headers.set("Authorization", token);
        }
        if (companyId != null) {
            headers.set("X-Company-Id", companyId);
        }

        // 1. Decrease raw materials from stock
        for (ProductionOrderItem item : order.getItems()) {
            try {
                Map<String, Object> decreaseRequest = Map.of(
                        "quantity", item.getRequiredQuantity(),
                        "documentNo", order.getOrderNo(),
                        "description", "Üretim için stok çıkışı: " + order.getOrderNo()
                );
                HttpEntity<Map<String, Object>> entity = new HttpEntity<>(decreaseRequest, headers);
                restTemplate.exchange(
                        stockServiceUrl + "/stock-items/" + item.getStockItemId() + "/decrease",
                        HttpMethod.PATCH, entity, Object.class);
                log.info("Decreased stock for item {} by {}", item.getStockCode(), item.getRequiredQuantity());
            } catch (Exception e) {
                log.error("Failed to decrease stock for item {}: {}", item.getStockCode(), e.getMessage());
                throw new IllegalStateException(
                        "Stok düşme hatası (" + item.getItemName() + "): " + e.getMessage());
            }
        }

        // 2. Increase finished product in stock
        try {
            Map<String, Object> increaseRequest = Map.of(
                    "quantity", order.getQuantity(),
                    "documentNo", order.getOrderNo(),
                    "description", "Üretimden giriş: " + order.getOrderNo()
            );
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(increaseRequest, headers);
            restTemplate.exchange(
                    stockServiceUrl + "/stock-items/" + order.getProductStockItemId() + "/increase",
                    HttpMethod.PATCH, entity, Object.class);
            log.info("Increased product stock for {} by {}", order.getProductName(), order.getQuantity());
        } catch (Exception e) {
            log.error("Failed to increase product stock: {}", e.getMessage());
            throw new IllegalStateException(
                    "Mamul stok artırma hatası (" + order.getProductName() + "): " + e.getMessage());
        }
    }

    private ProductionOrderResponse mapToResponse(ProductionOrder order) {
        List<ProductionOrderItemResponse> itemResponses = order.getItems().stream()
                .map(item -> ProductionOrderItemResponse.builder()
                        .id(item.getId())
                        .stockItemId(item.getStockItemId())
                        .stockCode(item.getStockCode())
                        .itemName(item.getItemName())
                        .requiredQuantity(item.getRequiredQuantity())
                        .unit(item.getUnit())
                        .build())
                .collect(Collectors.toList());

        return ProductionOrderResponse.builder()
                .id(order.getId())
                .orderNo(order.getOrderNo())
                .bomId(order.getBomId())
                .bomCode(order.getBomCode())
                .productStockItemId(order.getProductStockItemId())
                .productName(order.getProductName())
                .quantity(order.getQuantity())
                .status(order.getStatus())
                .plannedStartDate(order.getPlannedStartDate())
                .plannedEndDate(order.getPlannedEndDate())
                .actualStartDate(order.getActualStartDate())
                .actualEndDate(order.getActualEndDate())
                .requestedBy(order.getRequestedBy())
                .note(order.getNote())
                .purchaseRequestNo(order.getPurchaseRequestNo())
                .items(itemResponses)
                .createdAt(order.getCreatedAt())
                .updatedAt(order.getUpdatedAt())
                .build();
    }

    // ===== Material availability check =====

    private List<ProductionOrderResponse.MaterialShortage> checkMaterialAvailability(ProductionOrder order, String token, String companyId) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        if (token != null) headers.set("Authorization", token);
        if (companyId != null) headers.set("X-Company-Id", companyId);

        List<ProductionOrderResponse.MaterialShortage> shortages = new ArrayList<>();
        for (ProductionOrderItem item : order.getItems()) {
            BigDecimal available = getStockQuantity(item.getStockItemId(), headers);
            BigDecimal required = item.getRequiredQuantity();
            BigDecimal shortfall = required.subtract(available).max(BigDecimal.ZERO);
            if (shortfall.compareTo(BigDecimal.ZERO) > 0) {
                shortages.add(ProductionOrderResponse.MaterialShortage.builder()
                        .itemName(item.getItemName())
                        .stockCode(item.getStockCode())
                        .required(required)
                        .available(available)
                        .shortfall(shortfall)
                        .build());
            }
        }
        return shortages;
    }

    private BigDecimal getStockQuantity(Long stockItemId, HttpHeaders headers) {
        try {
            HttpEntity<Void> entity = new HttpEntity<>(headers);
            ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                    stockServiceUrl + "/stock-items/" + stockItemId,
                    HttpMethod.GET, entity,
                    new ParameterizedTypeReference<>() {});
            if (response.getBody() != null && response.getBody().containsKey("quantity")) {
                return new BigDecimal(response.getBody().get("quantity").toString());
            }
        } catch (Exception e) {
            log.error("Failed to get stock quantity for item {}: {}", stockItemId, e.getMessage());
        }
        return BigDecimal.ZERO;
    }

    private String autoCreatePurchaseRequest(ProductionOrder order,
                                              List<ProductionOrderResponse.MaterialShortage> shortages,
                                              String token) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        if (token != null) headers.set("Authorization", token);

        String reqNo = "MRP-" + order.getOrderNo();
        List<Map<String, Object>> items = new ArrayList<>();
        for (ProductionOrderResponse.MaterialShortage s : shortages) {
            items.add(Map.of(
                    "stockCode", s.getStockCode() != null ? s.getStockCode() : "",
                    "name", s.getItemName() != null ? s.getItemName() : "",
                    "quantity", s.getShortfall().intValue() > 0 ? s.getShortfall().intValue() : 1,
                    "unit", "adet"
            ));
        }

        Map<String, Object> prRequest = Map.of(
                "reqNo", reqNo,
                "requestedBy", "MRP System",
                "department", "Üretim",
                "note", "Üretim emri " + order.getOrderNo() + " için otomatik satın alma talebi",
                "items", items
        );

        try {
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(prRequest, headers);
            restTemplate.exchange(purchaseServiceUrl + "/purchase-requests",
                    HttpMethod.POST, entity, new ParameterizedTypeReference<Map<String, Object>>() {});
            log.info("Auto-created purchase request {} for order {}", reqNo, order.getOrderNo());
            return reqNo;
        } catch (Exception e) {
            log.error("Failed to auto-create purchase request for order {}: {}", order.getOrderNo(), e.getMessage());
            return null;
        }
    }

    /**
     * Re-check material availability for a WAITING order.
     * If all materials are now sufficient, transitions to PLANNED.
     */
    @Transactional
    public ProductionOrderResponse checkMaterials(Long id, String token, String companyId) {
        ProductionOrder order = productionOrderRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Production order not found with id: " + id));

        List<ProductionOrderResponse.MaterialShortage> shortages = checkMaterialAvailability(order, token, companyId);
        ProductionOrderResponse response = mapToResponse(order);

        if (shortages.isEmpty()) {
            // All materials now available
            if (order.getStatus() == ProductionOrderStatus.WAITING) {
                order.setStatus(ProductionOrderStatus.PLANNED);
                order = productionOrderRepository.save(order);
                response = mapToResponse(order);
                log.info("Order {} materials now sufficient, moved to PLANNED", order.getOrderNo());
            }
        } else {
            response.setMaterialShortages(shortages);
        }
        return response;
    }
}
