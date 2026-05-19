package com.koberp.production.service;

import com.koberp.production.dto.MrpAnalysisResponse;
import com.koberp.production.entity.ProductionOrder;
import com.koberp.production.entity.ProductionOrderItem;
import com.koberp.production.exception.ResourceNotFoundException;
import com.koberp.production.repository.ProductionOrderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class MrpService {

    private final ProductionOrderRepository productionOrderRepository;
    private final RestTemplate restTemplate;

    @Value("${services.stock.url}")
    private String stockServiceUrl;

    @Value("${services.purchase.url}")
    private String purchaseServiceUrl;

    @Transactional(readOnly = true)
    public MrpAnalysisResponse analyzeRequirements(Long productionOrderId, String token, String companyId) {
        ProductionOrder order = productionOrderRepository.findById(productionOrderId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Production order not found with id: " + productionOrderId));

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        if (token != null) {
            headers.set("Authorization", token);
        }
        if (companyId != null) {
            headers.set("X-Company-Id", companyId);
        }

        List<MrpAnalysisResponse.MaterialRequirement> materials = new ArrayList<>();
        boolean allAvailable = true;

        for (ProductionOrderItem item : order.getItems()) {
            BigDecimal available = getStockQuantity(item.getStockItemId(), headers);
            BigDecimal required = item.getRequiredQuantity();
            BigDecimal shortfall = required.subtract(available).max(BigDecimal.ZERO);
            boolean sufficient = shortfall.compareTo(BigDecimal.ZERO) == 0;

            if (!sufficient) allAvailable = false;

            materials.add(MrpAnalysisResponse.MaterialRequirement.builder()
                    .stockItemId(item.getStockItemId())
                    .stockCode(item.getStockCode())
                    .itemName(item.getItemName())
                    .unit(item.getUnit())
                    .requiredQuantity(required)
                    .availableQuantity(available)
                    .shortfall(shortfall)
                    .sufficient(sufficient)
                    .build());
        }

        // Create purchase requests for shortfalls
        List<String> createdPrNos = new ArrayList<>();
        if (!allAvailable) {
            try {
                String prNo = createPurchaseRequest(order, materials, headers);
                if (prNo != null) createdPrNos.add(prNo);
            } catch (Exception e) {
                log.error("Failed to create purchase request: {}", e.getMessage());
            }
        }

        return MrpAnalysisResponse.builder()
                .productionOrderId(order.getId())
                .orderNo(order.getOrderNo())
                .productName(order.getProductName())
                .productionQuantity(order.getQuantity())
                .materials(materials)
                .allMaterialsAvailable(allAvailable)
                .createdPurchaseRequestNos(createdPrNos)
                .build();
    }

    private BigDecimal getStockQuantity(Long stockItemId, HttpHeaders headers) {
        try {
            HttpEntity<Void> entity = new HttpEntity<>(headers);
            ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                    stockServiceUrl + "/stock-items/" + stockItemId,
                    HttpMethod.GET, entity,
                    new ParameterizedTypeReference<>() {});

            if (response.getBody() != null && response.getBody().containsKey("quantity")) {
                Object qty = response.getBody().get("quantity");
                return new BigDecimal(qty.toString());
            }
        } catch (Exception e) {
            log.error("Failed to get stock quantity for item {}: {}", stockItemId, e.getMessage());
        }
        return BigDecimal.ZERO;
    }

    private String createPurchaseRequest(ProductionOrder order,
                                          List<MrpAnalysisResponse.MaterialRequirement> materials,
                                          HttpHeaders headers) {
        List<MrpAnalysisResponse.MaterialRequirement> shortfallItems = materials.stream()
                .filter(m -> !m.isSufficient())
                .toList();

        if (shortfallItems.isEmpty()) return null;

        String reqNo = "MRP-" + order.getOrderNo();

        List<Map<String, Object>> items = new ArrayList<>();
        for (MrpAnalysisResponse.MaterialRequirement m : shortfallItems) {
            items.add(Map.of(
                    "stockCode", m.getStockCode() != null ? m.getStockCode() : "",
                    "name", m.getItemName() != null ? m.getItemName() : "",
                    "quantity", m.getShortfall().intValue() > 0 ? m.getShortfall().intValue() : 1,
                    "unit", m.getUnit() != null ? m.getUnit() : "adet"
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
            ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                    purchaseServiceUrl + "/purchase-requests",
                    HttpMethod.POST, entity,
                    new ParameterizedTypeReference<>() {});

            log.info("Created purchase request {} for production order {}", reqNo, order.getOrderNo());
            return reqNo;
        } catch (Exception e) {
            log.error("Failed to create purchase request for order {}: {}", order.getOrderNo(), e.getMessage());
            throw e;
        }
    }
}
