package com.koberp.stockservice.service;

import com.koberp.stockservice.dto.*;
import com.koberp.stockservice.entity.MovementType;
import com.koberp.stockservice.entity.StockItem;
import com.koberp.stockservice.entity.StockMovement;
import com.koberp.stockservice.exception.ConflictException;
import com.koberp.stockservice.exception.ResourceNotFoundException;
import com.koberp.stockservice.repository.StockItemRepository;
import com.koberp.stockservice.repository.StockMovementRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Slf4j
public class StockMovementService {

    private final StockMovementRepository stockMovementRepository;
    private final StockItemRepository stockItemRepository;

    @Transactional(readOnly = true)
    public PagedResponse<StockMovementResponse> getMovements(
            String search,
            MovementType movementType,
            String stockCode,
            LocalDateTime startDate,
            LocalDateTime endDate,
            int page,
            int size,
            String sort,
            String companyId) {

        log.info("Fetching stock movements with filters - page: {}, size: {}", page, size);

        Sort sortOrder = parseSort(sort);
        Pageable pageable = PageRequest.of(page, size, sortOrder);

        Specification<StockMovement> spec = StockMovementSpecification.withFilters(
                search, movementType, stockCode, startDate, endDate, companyId);

        Page<StockMovementResponse> resultPage = stockMovementRepository.findAll(spec, pageable)
                .map(this::mapToResponse);

        return PagedResponse.of(resultPage);
    }

    @Transactional
    public StockMovementResponse createMovement(StockMovementRequest request, String operatorName, String companyId) {
        log.info("Creating stock movement for stockItemId: {}, type: {}", request.getStockItemId(), request.getMovementType());

        StockItem stockItem = stockItemRepository.findByIdAndIsActiveTrueAndCompanyId(request.getStockItemId(), companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Stock item not found with id: " + request.getStockItemId()));

        BigDecimal newQuantity = applyMovement(stockItem, request.getMovementType(), request.getQuantity());

        StockMovement movement = StockMovement.builder()
                .stockItem(stockItem)
                .movementType(request.getMovementType())
                .quantity(request.getQuantity())
                .unit(request.getUnit())
                .operator(operatorName)
                .documentNo(request.getDocumentNo())
                .description(request.getDescription())
                .companyId(companyId)
                .build();

        StockMovement savedMovement = stockMovementRepository.save(movement);
        stockItemRepository.save(stockItem);

        log.info("Stock movement created with id: {}, new stock quantity: {}", savedMovement.getId(), newQuantity);

        StockMovementResponse response = mapToResponse(savedMovement);
        response.setNewStockQuantity(newQuantity);
        return response;
    }

    @Transactional(readOnly = true)
    public StockMovementSummaryResponse getMovementSummary(LocalDateTime startDate, LocalDateTime endDate) {
        log.info("Fetching stock movement summary");

        if (startDate == null) {
            startDate = LocalDateTime.of(2000, 1, 1, 0, 0);
        }
        if (endDate == null) {
            endDate = LocalDateTime.now().plusDays(1);
        }

        long totalMovements = stockMovementRepository.countByMovementDateBetween(startDate, endDate);
        long totalInbound = stockMovementRepository.countByMovementTypeAndMovementDateBetween(
                MovementType.GIRIS, startDate, endDate);
        long totalOutbound = stockMovementRepository.countByMovementTypeAndMovementDateBetween(
                MovementType.CIKIS, startDate, endDate);
        long totalCountAdjustments = stockMovementRepository.countByMovementTypeAndMovementDateBetween(
                MovementType.SAYIM_DUZELTME, startDate, endDate);

        return StockMovementSummaryResponse.builder()
                .totalMovements(totalMovements)
                .totalInbound(totalInbound)
                .totalOutbound(totalOutbound)
                .totalCountAdjustments(totalCountAdjustments)
                .build();
    }

    /**
     * Internal method used by increase/decrease endpoints and stock count completion.
     * Creates a movement record and updates stock atomically.
     */
    @Transactional
    public StockMovement createMovementInternal(
            StockItem stockItem,
            MovementType movementType,
            BigDecimal quantity,
            String unit,
            String operator,
            String documentNo,
            String description) {

        applyMovement(stockItem, movementType, quantity);

        StockMovement movement = StockMovement.builder()
                .stockItem(stockItem)
                .movementType(movementType)
                .quantity(quantity)
                .unit(unit)
                .operator(operator)
                .documentNo(documentNo)
                .description(description)
                .companyId(stockItem.getCompanyId())
                .build();

        StockMovement saved = stockMovementRepository.save(movement);
        stockItemRepository.save(stockItem);

        log.info("Internal movement created: id={}, type={}, qty={}, stockItemId={}",
                saved.getId(), movementType, quantity, stockItem.getId());

        return saved;
    }

    private BigDecimal applyMovement(StockItem stockItem, MovementType movementType, BigDecimal quantity) {
        BigDecimal currentQty = stockItem.getQuantity();
        BigDecimal newQuantity;

        switch (movementType) {
            case GIRIS:
                newQuantity = currentQty.add(quantity);
                break;
            case CIKIS:
                newQuantity = currentQty.subtract(quantity);
                if (newQuantity.compareTo(BigDecimal.ZERO) < 0) {
                    throw new ConflictException(
                            "Insufficient stock. Current quantity: " + currentQty + ", requested: " + quantity);
                }
                break;
            case SAYIM_DUZELTME:
                // For count adjustments, quantity can be positive (increase) or negative (decrease)
                // The quantity field stores the absolute diff; direction is determined by sign
                newQuantity = currentQty.add(quantity);
                if (newQuantity.compareTo(BigDecimal.ZERO) < 0) {
                    newQuantity = BigDecimal.ZERO;
                }
                break;
            default:
                throw new IllegalArgumentException("Unknown movement type: " + movementType);
        }

        stockItem.setQuantity(newQuantity);
        return newQuantity;
    }

    private StockMovementResponse mapToResponse(StockMovement movement) {
        StockItem stockItem = movement.getStockItem();
        return StockMovementResponse.builder()
                .id(movement.getId())
                .stockItemId(stockItem.getId())
                .stockCode(stockItem.getStockCode())
                .productName(stockItem.getName())
                .movementType(movement.getMovementType())
                .quantity(movement.getQuantity())
                .unit(movement.getUnit())
                .operator(movement.getOperator())
                .documentNo(movement.getDocumentNo())
                .description(movement.getDescription())
                .movementDate(movement.getMovementDate())
                .build();
    }

    private Sort parseSort(String sort) {
        if (sort == null || sort.isBlank()) {
            return Sort.by(Sort.Direction.DESC, "movementDate");
        }
        String[] parts = sort.split(",");
        String property = parts[0];
        Sort.Direction direction = (parts.length > 1 && "asc".equalsIgnoreCase(parts[1]))
                ? Sort.Direction.ASC : Sort.Direction.DESC;
        return Sort.by(direction, property);
    }
}
