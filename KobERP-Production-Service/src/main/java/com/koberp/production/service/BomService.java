package com.koberp.production.service;

import com.koberp.production.dto.*;
import com.koberp.production.entity.*;
import com.koberp.production.exception.ResourceNotFoundException;
import com.koberp.production.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class BomService {

    private final BomRepository bomRepository;
    private final WorkstationRepository workstationRepository;

    @Transactional(readOnly = true)
    public List<BomResponse> getAllActiveBoms(String companyId) {
        return bomRepository.findByIsActiveTrueAndCompanyId(companyId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<BomResponse> searchBoms(String search, String companyId) {
        if (search == null || search.isBlank()) {
            return getAllActiveBoms(companyId);
        }
        return bomRepository.searchByProductNameOrCodeAndCompanyId(search, companyId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public BomResponse getBomById(Long id, String companyId) {
        Bom bom = bomRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("BOM not found with id: " + id));
        return mapToResponse(bom);
    }

    @Transactional
    public BomResponse createBom(BomRequest request, String companyId) {
        Long maxId = bomRepository.findMaxId();
        String bomCode = String.format("BOM-%04d", maxId + 1);

        Bom bom = Bom.builder()
                .bomCode(bomCode)
                .companyId(companyId)
                .productStockItemId(request.getProductStockItemId())
                .productName(request.getProductName())
                .productStockCode(request.getProductStockCode())
                .outputQuantity(request.getOutputQuantity() != null ? request.getOutputQuantity() : BigDecimal.ONE)
                .description(request.getDescription())
                .isActive(request.getIsActive() != null ? request.getIsActive() : true)
                .items(new ArrayList<>())
                .routings(new ArrayList<>())
                .build();

        // Add BOM items
        if (request.getItems() != null) {
            for (BomItemRequest itemReq : request.getItems()) {
                BomItem item = BomItem.builder()
                        .bom(bom)
                        .stockItemId(itemReq.getStockItemId())
                        .stockCode(itemReq.getStockCode())
                        .itemName(itemReq.getItemName())
                        .quantity(itemReq.getQuantity())
                        .unit(itemReq.getUnit())
                        .wastePercentage(itemReq.getWastePercentage() != null ? itemReq.getWastePercentage() : BigDecimal.ZERO)
                        .build();
                bom.getItems().add(item);
            }
        }

        // Add BOM routings
        if (request.getRoutings() != null) {
            for (BomRoutingRequest routingReq : request.getRoutings()) {
                Workstation ws = workstationRepository.findById(routingReq.getWorkstationId())
                        .orElseThrow(() -> new ResourceNotFoundException(
                                "Workstation not found with id: " + routingReq.getWorkstationId()));
                BomRouting routing = BomRouting.builder()
                        .bom(bom)
                        .workstation(ws)
                        .stepOrder(routingReq.getStepOrder())
                        .operationName(routingReq.getOperationName())
                        .durationMinutes(routingReq.getDurationMinutes())
                        .description(routingReq.getDescription())
                        .build();
                bom.getRoutings().add(routing);
            }
        }

        bom = bomRepository.save(bom);
        log.info("Created BOM: {} for product: {}", bom.getBomCode(), bom.getProductName());
        return mapToResponse(bom);
    }

    @Transactional
    public BomResponse updateBom(Long id, BomRequest request, String companyId) {
        Bom bom = bomRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("BOM not found with id: " + id));

        bom.setProductStockItemId(request.getProductStockItemId());
        bom.setProductName(request.getProductName());
        bom.setProductStockCode(request.getProductStockCode());
        bom.setOutputQuantity(request.getOutputQuantity() != null ? request.getOutputQuantity() : BigDecimal.ONE);
        bom.setDescription(request.getDescription());
        if (request.getIsActive() != null) bom.setIsActive(request.getIsActive());

        // Replace items
        bom.getItems().clear();
        if (request.getItems() != null) {
            for (BomItemRequest itemReq : request.getItems()) {
                BomItem item = BomItem.builder()
                        .bom(bom)
                        .stockItemId(itemReq.getStockItemId())
                        .stockCode(itemReq.getStockCode())
                        .itemName(itemReq.getItemName())
                        .quantity(itemReq.getQuantity())
                        .unit(itemReq.getUnit())
                        .wastePercentage(itemReq.getWastePercentage() != null ? itemReq.getWastePercentage() : BigDecimal.ZERO)
                        .build();
                bom.getItems().add(item);
            }
        }

        // Replace routings
        bom.getRoutings().clear();
        if (request.getRoutings() != null) {
            for (BomRoutingRequest routingReq : request.getRoutings()) {
                Workstation ws = workstationRepository.findById(routingReq.getWorkstationId())
                        .orElseThrow(() -> new ResourceNotFoundException(
                                "Workstation not found with id: " + routingReq.getWorkstationId()));
                BomRouting routing = BomRouting.builder()
                        .bom(bom)
                        .workstation(ws)
                        .stepOrder(routingReq.getStepOrder())
                        .operationName(routingReq.getOperationName())
                        .durationMinutes(routingReq.getDurationMinutes())
                        .description(routingReq.getDescription())
                        .build();
                bom.getRoutings().add(routing);
            }
        }

        bom = bomRepository.save(bom);
        log.info("Updated BOM: {}", bom.getBomCode());
        return mapToResponse(bom);
    }

    @Transactional
    public void deleteBom(Long id, String companyId) {
        Bom bom = bomRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("BOM not found with id: " + id));
        bom.setIsActive(false);
        bomRepository.save(bom);
        log.info("Soft deleted BOM: {}", bom.getBomCode());
    }

    @Transactional
    public BomResponse copyBom(Long id, String companyId) {
        Bom source = bomRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("BOM not found with id: " + id));

        Long maxId = bomRepository.findMaxId();
        String newCode = String.format("BOM-%04d", maxId + 1);

        Bom copy = Bom.builder()
                .bomCode(newCode)
                .companyId(companyId)
                .productStockItemId(source.getProductStockItemId())
                .productName(source.getProductName())
                .productStockCode(source.getProductStockCode())
                .outputQuantity(source.getOutputQuantity())
                .description("Copy of " + source.getBomCode() + " - " +
                        (source.getDescription() != null ? source.getDescription() : ""))
                .isActive(true)
                .items(new ArrayList<>())
                .routings(new ArrayList<>())
                .build();

        for (BomItem srcItem : source.getItems()) {
            BomItem item = BomItem.builder()
                    .bom(copy)
                    .stockItemId(srcItem.getStockItemId())
                    .stockCode(srcItem.getStockCode())
                    .itemName(srcItem.getItemName())
                    .quantity(srcItem.getQuantity())
                    .unit(srcItem.getUnit())
                    .wastePercentage(srcItem.getWastePercentage())
                    .build();
            copy.getItems().add(item);
        }

        for (BomRouting srcRouting : source.getRoutings()) {
            BomRouting routing = BomRouting.builder()
                    .bom(copy)
                    .workstation(srcRouting.getWorkstation())
                    .stepOrder(srcRouting.getStepOrder())
                    .operationName(srcRouting.getOperationName())
                    .durationMinutes(srcRouting.getDurationMinutes())
                    .description(srcRouting.getDescription())
                    .build();
            copy.getRoutings().add(routing);
        }

        copy = bomRepository.save(copy);
        log.info("Copied BOM {} to {}", source.getBomCode(), copy.getBomCode());
        return mapToResponse(copy);
    }

    private BomResponse mapToResponse(Bom bom) {
        List<BomItemResponse> itemResponses = bom.getItems().stream()
                .map(item -> BomItemResponse.builder()
                        .id(item.getId())
                        .stockItemId(item.getStockItemId())
                        .stockCode(item.getStockCode())
                        .itemName(item.getItemName())
                        .quantity(item.getQuantity())
                        .unit(item.getUnit())
                        .wastePercentage(item.getWastePercentage())
                        .effectiveQuantity(item.getEffectiveQuantity())
                        .build())
                .collect(Collectors.toList());

        List<BomRoutingResponse> routingResponses = bom.getRoutings().stream()
                .map(r -> BomRoutingResponse.builder()
                        .id(r.getId())
                        .workstationId(r.getWorkstation().getId())
                        .workstationName(r.getWorkstation().getName())
                        .stepOrder(r.getStepOrder())
                        .operationName(r.getOperationName())
                        .durationMinutes(r.getDurationMinutes())
                        .description(r.getDescription())
                        .build())
                .collect(Collectors.toList());

        return BomResponse.builder()
                .id(bom.getId())
                .bomCode(bom.getBomCode())
                .productStockItemId(bom.getProductStockItemId())
                .productName(bom.getProductName())
                .productStockCode(bom.getProductStockCode())
                .outputQuantity(bom.getOutputQuantity())
                .description(bom.getDescription())
                .isActive(bom.getIsActive())
                .items(itemResponses)
                .routings(routingResponses)
                .createdAt(bom.getCreatedAt())
                .updatedAt(bom.getUpdatedAt())
                .build();
    }
}
