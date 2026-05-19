package com.koberp.stockservice.service;

import com.koberp.stockservice.dto.StockItemRequest;
import com.koberp.stockservice.dto.StockItemResponse;
import com.koberp.stockservice.dto.StockQuantityUpdateRequest;
import com.koberp.stockservice.entity.MovementType;
import com.koberp.stockservice.entity.StockItem;
import com.koberp.stockservice.exception.ResourceNotFoundException;
import com.koberp.stockservice.repository.StockItemRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class StockItemService {

    private final StockItemRepository stockItemRepository;
    private final @Lazy StockMovementService stockMovementService;

    @Transactional(readOnly = true)
    public List<StockItemResponse> getAllActiveStockItems(String companyId) {
        log.info("Fetching all active stock items for company: {}", companyId);
        return stockItemRepository.findByIsActiveTrueAndCompanyId(companyId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public StockItemResponse getStockItemById(Long id, String companyId) {
        log.info("Fetching stock item with id: {}", id);
        StockItem stockItem = stockItemRepository.findByIdAndIsActiveTrueAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Stock item not found with id: " + id));
        return mapToResponse(stockItem);
    }

    @Transactional
    public StockItemResponse createStockItem(StockItemRequest request, String companyId) {
        log.info("Creating new stock item: {}", request.getName());

        // Generate stockCode before save using next available ID
        Long maxId = stockItemRepository.findMaxId();
        String stockCode = "STK-" + String.format("%04d", maxId + 1);
        
        StockItem stockItem = StockItem.builder()
                .name(request.getName())
                .quantity(request.getQuantity())
                .unit(request.getUnit())
                .unitPrice(request.getUnitPrice())
                .type(request.getType())
                .productType(request.getProductType() != null ? request.getProductType() : "DIGER")
                .supplier(request.getSupplier())
                .minStockLevel(request.getMinStockLevel())
                .maxStockLevel(request.getMaxStockLevel())
                .barcode(request.getBarcode())
                .description(request.getDescription())
                .location(request.getLocation())
                .isActive(request.getIsActive() != null ? request.getIsActive() : true)
                .stockCode(stockCode)
                .companyId(companyId)
                .build();

        StockItem savedItem = stockItemRepository.save(stockItem);
        
        log.info("Stock item created successfully with id: {}", savedItem.getId());
        return mapToResponse(savedItem);
    }

    @Transactional
    public StockItemResponse updateStockItem(Long id, StockItemRequest request, String companyId) {
        log.info("Updating stock item with id: {}", id);
        
        StockItem stockItem = stockItemRepository.findByIdAndIsActiveTrueAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Stock item not found with id: " + id));

        stockItem.setName(request.getName());
        stockItem.setQuantity(request.getQuantity());
        stockItem.setUnit(request.getUnit());
        stockItem.setUnitPrice(request.getUnitPrice());
        stockItem.setType(request.getType());
        if (request.getProductType() != null) {
            stockItem.setProductType(request.getProductType());
        }
        stockItem.setSupplier(request.getSupplier());
        stockItem.setMinStockLevel(request.getMinStockLevel());
        stockItem.setMaxStockLevel(request.getMaxStockLevel());
        stockItem.setBarcode(request.getBarcode());
        stockItem.setDescription(request.getDescription());
        stockItem.setLocation(request.getLocation());
        if (request.getIsActive() != null) {
            stockItem.setIsActive(request.getIsActive());
        }

        StockItem updatedItem = stockItemRepository.save(stockItem);
        log.info("Stock item updated successfully with id: {}", updatedItem.getId());
        return mapToResponse(updatedItem);
    }

    @Transactional
    public void deleteStockItem(Long id, String companyId) {
        log.info("Deleting stock item with id: {}", id);
        
        StockItem stockItem = stockItemRepository.findByIdAndIsActiveTrueAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Stock item not found with id: " + id));

        stockItem.setIsActive(false);
        stockItemRepository.save(stockItem);
        log.info("Stock item soft deleted successfully with id: {}", id);
    }

    @Transactional
    public StockItemResponse increaseStock(Long id, StockQuantityUpdateRequest request, String operatorName) {
        log.info("Increasing stock for item id: {} by quantity: {}", id, request.getQuantity());
        
        StockItem stockItem = stockItemRepository.findByIdAndIsActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Stock item not found with id: " + id));

        stockMovementService.createMovementInternal(
                stockItem,
                MovementType.GIRIS,
                request.getQuantity(),
                stockItem.getUnit(),
                operatorName,
                request.getDocumentNo(),
                request.getDescription() != null ? request.getDescription() : "Hızlı stok artırma"
        );

        log.info("Stock increased successfully. New quantity: {}", stockItem.getQuantity());
        return mapToResponse(stockItem);
    }

    @Transactional
    public StockItemResponse decreaseStock(Long id, StockQuantityUpdateRequest request, String operatorName) {
        log.info("Decreasing stock for item id: {} by quantity: {}", id, request.getQuantity());
        
        StockItem stockItem = stockItemRepository.findByIdAndIsActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Stock item not found with id: " + id));

        stockMovementService.createMovementInternal(
                stockItem,
                MovementType.CIKIS,
                request.getQuantity(),
                stockItem.getUnit(),
                operatorName,
                request.getDocumentNo(),
                request.getDescription() != null ? request.getDescription() : "Hızlı stok azaltma"
        );

        log.info("Stock decreased successfully. New quantity: {}", stockItem.getQuantity());
        return mapToResponse(stockItem);
    }

    @Transactional(readOnly = true)
    public List<StockItemResponse> getByProductType(String productType, String companyId) {
        log.info("Fetching stock items by productType: {}", productType);
        return stockItemRepository.findByProductTypeAndIsActiveTrueAndCompanyId(productType, companyId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<StockItemResponse> searchByName(String name, String companyId) {
        log.info("Searching stock items by name: {}", name);
        return stockItemRepository.findByNameContainingIgnoreCaseAndIsActiveTrueAndCompanyId(name, companyId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<StockItemResponse> getLowStockItems(String companyId) {
        log.info("Fetching low stock items");
        return stockItemRepository.findLowStockItems(companyId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<StockItemResponse> getOverStockItems(String companyId) {
        log.info("Fetching over stock items");
        return stockItemRepository.findOverStockItems(companyId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    private StockItemResponse mapToResponse(StockItem stockItem) {
        return StockItemResponse.builder()
                .id(stockItem.getId())
                .stockCode(stockItem.getStockCode())
                .name(stockItem.getName())
                .quantity(stockItem.getQuantity())
                .unit(stockItem.getUnit())
                .unitPrice(stockItem.getUnitPrice())
                .totalValue(stockItem.getTotalValue())
                .type(stockItem.getType())
                .productType(stockItem.getProductType())
                .supplier(stockItem.getSupplier())
                .minStockLevel(stockItem.getMinStockLevel())
                .maxStockLevel(stockItem.getMaxStockLevel())
                .barcode(stockItem.getBarcode())
                .description(stockItem.getDescription())
                .location(stockItem.getLocation())
                .isActive(stockItem.getIsActive())
                .createdAt(stockItem.getCreatedAt())
                .updatedAt(stockItem.getUpdatedAt())
                .build();
    }
}
