package com.koberp.production.service;

import com.koberp.production.dto.*;
import com.koberp.production.entity.*;
import com.koberp.production.exception.ResourceNotFoundException;
import com.koberp.production.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ProductionCostService {

    private final ProductionCostRepository productionCostRepository;
    private final ProductionOrderRepository productionOrderRepository;
    private final BomRepository bomRepository;
    private final RestTemplate restTemplate;

    @Value("${services.stock.url}")
    private String stockServiceUrl;

    @Transactional(readOnly = true)
    public List<ProductionCostResponse> getCostsByOrderId(Long orderId) {
        return productionCostRepository.findByProductionOrderId(orderId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ProductionCostSummaryResponse getCostSummary(Long orderId) {
        ProductionOrder order = productionOrderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Production order not found with id: " + orderId));

        List<ProductionCost> costs = productionCostRepository.findByProductionOrderId(orderId);
        BigDecimal materialCost = productionCostRepository.sumByProductionOrderIdAndCostType(orderId, CostType.MATERIAL);
        BigDecimal laborCost = productionCostRepository.sumByProductionOrderIdAndCostType(orderId, CostType.LABOR);
        BigDecimal overheadCost = productionCostRepository.sumByProductionOrderIdAndCostType(orderId, CostType.OVERHEAD);
        BigDecimal totalCost = materialCost.add(laborCost).add(overheadCost);
        BigDecimal unitCost = order.getQuantity().compareTo(BigDecimal.ZERO) > 0
                ? totalCost.divide(order.getQuantity(), 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        return ProductionCostSummaryResponse.builder()
                .productionOrderId(orderId)
                .orderNo(order.getOrderNo())
                .totalMaterialCost(materialCost)
                .totalLaborCost(laborCost)
                .totalOverheadCost(overheadCost)
                .totalCost(totalCost)
                .unitCost(unitCost)
                .productionQuantity(order.getQuantity())
                .currency("TRY")
                .details(costs.stream().map(this::mapToResponse).collect(Collectors.toList()))
                .build();
    }

    @Transactional
    public ProductionCostResponse addCost(ProductionCostRequest request) {
        ProductionOrder order = productionOrderRepository.findById(request.getProductionOrderId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Production order not found with id: " + request.getProductionOrderId()));

        ProductionCost cost = ProductionCost.builder()
                .productionOrderId(order.getId())
                .orderNo(order.getOrderNo())
                .costType(request.getCostType())
                .description(request.getDescription())
                .amount(request.getAmount())
                .currency(request.getCurrency() != null ? request.getCurrency() : "TRY")
                .companyId(order.getCompanyId())
                .build();

        cost = productionCostRepository.save(cost);
        log.info("Added {} cost of {} to order {}", cost.getCostType(), cost.getAmount(), order.getOrderNo());
        return mapToResponse(cost);
    }

    @Transactional
    public void deleteCost(Long costId) {
        ProductionCost cost = productionCostRepository.findById(costId)
                .orElseThrow(() -> new ResourceNotFoundException("Production cost not found with id: " + costId));
        productionCostRepository.delete(cost);
        log.info("Deleted cost record {}", costId);
    }

    @Transactional
    public void calculateMaterialCosts(Long orderId, String token, String companyId) {
        ProductionOrder order = productionOrderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Production order not found with id: " + orderId));

        // Remove existing material costs for this order
        List<ProductionCost> existingMaterialCosts =
                productionCostRepository.findByProductionOrderIdAndCostType(orderId, CostType.MATERIAL);
        productionCostRepository.deleteAll(existingMaterialCosts);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        if (token != null) {
            headers.set("Authorization", token);
        }
        if (companyId != null) {
            headers.set("X-Company-Id", companyId);
        }

        for (ProductionOrderItem item : order.getItems()) {
            BigDecimal unitPrice = getStockUnitPrice(item.getStockItemId(), headers);
            BigDecimal materialAmount = item.getRequiredQuantity().multiply(unitPrice)
                    .setScale(2, RoundingMode.HALF_UP);

            ProductionCost cost = ProductionCost.builder()
                    .productionOrderId(orderId)
                    .orderNo(order.getOrderNo())
                    .costType(CostType.MATERIAL)
                    .description("Malzeme: " + item.getItemName() + " (" + item.getRequiredQuantity() + " " + item.getUnit() + ")")
                    .amount(materialAmount)
                    .currency("TRY")
                    .companyId(order.getCompanyId())
                    .build();
            productionCostRepository.save(cost);
        }

        // Calculate labor costs from BOM routings
        Bom bom = bomRepository.findById(order.getBomId()).orElse(null);
        if (bom != null) {
            BigDecimal multiplier = order.getQuantity().divide(bom.getOutputQuantity(), 4, RoundingMode.HALF_UP);
            for (BomRouting routing : bom.getRoutings()) {
                if (routing.getDurationMinutes() != null && routing.getWorkstation().getHourlyRate() != null) {
                    BigDecimal totalMinutes = BigDecimal.valueOf(routing.getDurationMinutes()).multiply(multiplier);
                    BigDecimal hourlyRate = routing.getWorkstation().getHourlyRate();
                    BigDecimal laborAmount = totalMinutes
                            .divide(BigDecimal.valueOf(60), 4, RoundingMode.HALF_UP)
                            .multiply(hourlyRate)
                            .setScale(2, RoundingMode.HALF_UP);

                    ProductionCost laborCost = ProductionCost.builder()
                            .productionOrderId(orderId)
                            .orderNo(order.getOrderNo())
                            .costType(CostType.LABOR)
                            .description("İşçilik: " + routing.getOperationName() +
                                    " @ " + routing.getWorkstation().getName() +
                                    " (" + totalMinutes.setScale(0, RoundingMode.HALF_UP) + " dk)")
                            .amount(laborAmount)
                            .currency("TRY")
                            .companyId(order.getCompanyId())
                            .build();
                    productionCostRepository.save(laborCost);
                }
            }
        }

        log.info("Calculated material and labor costs for order {}", order.getOrderNo());
    }

    private BigDecimal getStockUnitPrice(Long stockItemId, HttpHeaders headers) {
        try {
            HttpEntity<Void> entity = new HttpEntity<>(headers);
            ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                    stockServiceUrl + "/stock-items/" + stockItemId,
                    HttpMethod.GET, entity,
                    new ParameterizedTypeReference<>() {});

            if (response.getBody() != null && response.getBody().containsKey("unitPrice")) {
                Object price = response.getBody().get("unitPrice");
                return new BigDecimal(price.toString());
            }
        } catch (Exception e) {
            log.error("Failed to get unit price for stock item {}: {}", stockItemId, e.getMessage());
        }
        return BigDecimal.ZERO;
    }

    private ProductionCostResponse mapToResponse(ProductionCost cost) {
        return ProductionCostResponse.builder()
                .id(cost.getId())
                .productionOrderId(cost.getProductionOrderId())
                .orderNo(cost.getOrderNo())
                .costType(cost.getCostType())
                .description(cost.getDescription())
                .amount(cost.getAmount())
                .currency(cost.getCurrency())
                .createdAt(cost.getCreatedAt())
                .build();
    }
}
