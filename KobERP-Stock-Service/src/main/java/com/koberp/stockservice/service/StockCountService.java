package com.koberp.stockservice.service;

import com.koberp.stockservice.dto.*;
import com.koberp.stockservice.entity.*;
import com.koberp.stockservice.exception.ConflictException;
import com.koberp.stockservice.exception.ResourceNotFoundException;
import com.koberp.stockservice.repository.StockCountItemRepository;
import com.koberp.stockservice.repository.StockCountRepository;
import com.koberp.stockservice.repository.StockItemRepository;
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
import java.time.LocalDate;
import java.time.Year;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class StockCountService {

    private final StockCountRepository stockCountRepository;
    private final StockCountItemRepository stockCountItemRepository;
    private final StockItemRepository stockItemRepository;
    private final StockMovementService stockMovementService;

    @Transactional(readOnly = true)
    public PagedResponse<StockCountResponse> getCounts(
            CountStatus status,
            String warehouse,
            LocalDate startDate,
            LocalDate endDate,
            int page,
            int size,
            String companyId) {

        log.info("Fetching stock counts with filters - page: {}, size: {}", page, size);

        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        Specification<StockCount> spec = StockCountSpecification.withFilters(status, warehouse, startDate, endDate, companyId);

        Page<StockCountResponse> resultPage = stockCountRepository.findAll(spec, pageable)
                .map(this::mapToResponse);

        return PagedResponse.of(resultPage);
    }

    @Transactional
    public StockCountResponse createCount(StockCountRequest request, String operatorName, String companyId) {
        log.info("Creating new stock count for warehouse: {}", request.getWarehouse());

        String countNo = generateCountNo();

        StockCount stockCount = StockCount.builder()
                .countNo(countNo)
                .warehouse(request.getWarehouse())
                .startDate(LocalDate.now())
                .operator(operatorName)
                .status(CountStatus.IN_PROGRESS)
                .companyId(companyId)
                .build();

        StockCount savedCount = stockCountRepository.save(stockCount);

        // Add all active stock items for this company as count items with expected = current quantity
        List<StockItem> activeItems = stockItemRepository.findByIsActiveTrueAndCompanyId(companyId);
        for (StockItem item : activeItems) {
            StockCountItem countItem = StockCountItem.builder()
                    .stockCount(savedCount)
                    .stockItem(item)
                    .expected(item.getQuantity())
                    .build();
            stockCountItemRepository.save(countItem);
        }

        log.info("Stock count created with id: {}, countNo: {}, items: {}", savedCount.getId(), countNo, activeItems.size());

        StockCountResponse response = mapToResponse(savedCount);
        response.setTotalItems(activeItems.size());
        return response;
    }

    @Transactional(readOnly = true)
    public StockCountDetailResponse getCountDetail(Long id) {
        log.info("Fetching stock count detail for id: {}", id);

        StockCount stockCount = stockCountRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Stock count not found with id: " + id));

        return mapToDetailResponse(stockCount);
    }

    @Transactional
    public StockCountDetailResponse addCountItems(Long id, StockCountItemRequest request) {
        log.info("Adding/updating count items for stock count id: {}", id);

        StockCount stockCount = stockCountRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Stock count not found with id: " + id));

        if (stockCount.getStatus() == CountStatus.COMPLETED) {
            throw new ConflictException("Cannot add items to a completed stock count");
        }

        List<StockCountItem> existingItems = stockCountItemRepository.findByStockCountId(id);
        Map<Long, StockCountItem> itemMap = existingItems.stream()
                .collect(Collectors.toMap(ci -> ci.getStockItem().getId(), ci -> ci));

        for (StockCountItemRequest.CountItemEntry entry : request.getItems()) {
            StockCountItem countItem = itemMap.get(entry.getStockItemId());
            if (countItem == null) {
                // Item not in count yet, add it
                StockItem stockItem = stockItemRepository.findById(entry.getStockItemId())
                        .orElseThrow(() -> new ResourceNotFoundException(
                                "Stock item not found with id: " + entry.getStockItemId()));
                countItem = StockCountItem.builder()
                        .stockCount(stockCount)
                        .stockItem(stockItem)
                        .expected(stockItem.getQuantity())
                        .counted(entry.getCounted())
                        .diff(entry.getCounted().subtract(stockItem.getQuantity()))
                        .build();
            } else {
                countItem.setCounted(entry.getCounted());
                countItem.setDiff(entry.getCounted().subtract(countItem.getExpected()));
            }
            stockCountItemRepository.save(countItem);
        }

        log.info("Count items updated for stock count id: {}", id);
        return mapToDetailResponse(stockCount);
    }

    @Transactional
    public StockCountCompleteResponse completeCount(Long id, StockCountCompleteRequest request, String operatorName) {
        log.info("Completing stock count id: {}", id);

        StockCount stockCount = stockCountRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Stock count not found with id: " + id));

        if (stockCount.getStatus() == CountStatus.COMPLETED) {
            throw new ConflictException("Stock count is already completed");
        }

        List<StockCountItem> items = stockCountItemRepository.findByStockCountId(id);

        // Calculate diffs for items that have been counted
        int diffCount = 0;
        int adjustmentMovementCount = 0;

        for (StockCountItem item : items) {
            if (item.getCounted() != null) {
                BigDecimal diff = item.getCounted().subtract(item.getExpected());
                item.setDiff(diff);
                stockCountItemRepository.save(item);

                if (diff.compareTo(BigDecimal.ZERO) != 0) {
                    diffCount++;

                    if (request.isApplyDifferencesToStock() || request.isCreateAdjustmentMovements()) {
                        StockItem stockItem = item.getStockItem();

                        if (request.isApplyDifferencesToStock()) {
                            // Apply diff to stock through movement service
                            stockMovementService.createMovementInternal(
                                    stockItem,
                                    MovementType.SAYIM_DUZELTME,
                                    diff,
                                    stockItem.getUnit(),
                                    operatorName,
                                    "SYM-ADJ-" + stockCount.getCountNo(),
                                    "Sayım düzeltmesi - " + stockCount.getCountNo()
                            );
                            adjustmentMovementCount++;
                        }
                    }
                }
            }
        }

        stockCount.setStatus(CountStatus.COMPLETED);
        stockCount.setEndDate(LocalDate.now());
        stockCountRepository.save(stockCount);

        log.info("Stock count completed: id={}, diffCount={}, adjustments={}", id, diffCount, adjustmentMovementCount);

        return StockCountCompleteResponse.builder()
                .id(stockCount.getId())
                .status(CountStatus.COMPLETED)
                .endDate(stockCount.getEndDate())
                .diffCount(diffCount)
                .adjustmentMovementCount(adjustmentMovementCount)
                .build();
    }

    private String generateCountNo() {
        String prefix = "SYM-" + Year.now().getValue() + "-";
        String likePrefix = prefix + "%";
        int maxSeq;
        try {
            maxSeq = stockCountRepository.findMaxSequenceByPrefix(likePrefix);
        } catch (Exception e) {
            maxSeq = 0;
        }
        return prefix + String.format("%04d", maxSeq + 1);
    }

    private StockCountResponse mapToResponse(StockCount stockCount) {
        List<StockCountItem> items = stockCountItemRepository.findByStockCountId(stockCount.getId());
        int totalItems = items.size();
        int diffCount = (int) items.stream()
                .filter(i -> i.getDiff() != null && i.getDiff().compareTo(BigDecimal.ZERO) != 0)
                .count();

        return StockCountResponse.builder()
                .id(stockCount.getId())
                .countNo(stockCount.getCountNo())
                .warehouse(stockCount.getWarehouse())
                .startDate(stockCount.getStartDate())
                .endDate(stockCount.getEndDate())
                .operator(stockCount.getOperator())
                .status(stockCount.getStatus())
                .totalItems(totalItems)
                .diffCount(stockCount.getStatus() == CountStatus.COMPLETED ? diffCount : null)
                .build();
    }

    private StockCountDetailResponse mapToDetailResponse(StockCount stockCount) {
        List<StockCountItem> items = stockCountItemRepository.findByStockCountId(stockCount.getId());
        int totalItems = items.size();
        int diffCount = (int) items.stream()
                .filter(i -> i.getDiff() != null && i.getDiff().compareTo(BigDecimal.ZERO) != 0)
                .count();

        List<StockCountItemResponse> itemResponses = items.stream()
                .map(this::mapToItemResponse)
                .collect(Collectors.toList());

        return StockCountDetailResponse.builder()
                .id(stockCount.getId())
                .countNo(stockCount.getCountNo())
                .warehouse(stockCount.getWarehouse())
                .startDate(stockCount.getStartDate())
                .endDate(stockCount.getEndDate())
                .operator(stockCount.getOperator())
                .status(stockCount.getStatus())
                .totalItems(totalItems)
                .diffCount(stockCount.getStatus() == CountStatus.COMPLETED ? diffCount : null)
                .items(itemResponses)
                .build();
    }

    private StockCountItemResponse mapToItemResponse(StockCountItem item) {
        StockItem stockItem = item.getStockItem();
        return StockCountItemResponse.builder()
                .id(item.getId())
                .stockItemId(stockItem.getId())
                .stockCode(stockItem.getStockCode())
                .name(stockItem.getName())
                .unit(stockItem.getUnit())
                .expected(item.getExpected())
                .counted(item.getCounted())
                .diff(item.getDiff())
                .build();
    }
}
