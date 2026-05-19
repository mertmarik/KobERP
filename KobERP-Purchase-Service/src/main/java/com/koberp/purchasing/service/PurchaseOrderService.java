package com.koberp.purchasing.service;

import com.koberp.purchasing.dto.*;
import com.koberp.purchasing.entity.PurchaseOrder;
import com.koberp.purchasing.entity.PurchaseOrderItem;
import com.koberp.purchasing.exception.InvalidStatusTransitionException;
import com.koberp.purchasing.exception.ResourceNotFoundException;
import com.koberp.purchasing.repository.PurchaseOrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PurchaseOrderService {

    private final PurchaseOrderRepository purchaseOrderRepository;

    private static final Set<String> VALID_STATUSES = Set.of("Beklemede", "Onaylandı", "Teslim Edildi", "İptal", "Kapandı");

    @Transactional
    public PurchaseOrderResponse createPurchaseOrder(PurchaseOrderRequest request, String companyId) {
        PurchaseOrder po = new PurchaseOrder();
        po.setPoNo(request.getPoNo());
        po.setSupplierId(request.getSupplierId());
        po.setSupplierName(request.getSupplierName());
        po.setSupplierCode(request.getSupplierCode());
        po.setOrderDate(request.getOrderDate() != null ? request.getOrderDate() : LocalDate.now());
        po.setExpectedDelivery(request.getExpectedDelivery());
        po.setCurrency(request.getCurrency() != null ? request.getCurrency() : "TRY");
        po.setStatus(request.getStatus() != null ? request.getStatus() : "Beklemede");
        po.setNote(request.getNote());
        po.setSourceReqNo(request.getSourceReqNo());
        po.setCompanyId(companyId);

        if (request.getItems() != null) {
            List<PurchaseOrderItem> items = new ArrayList<>();
            for (PurchaseOrderItemRequest itemReq : request.getItems()) {
                PurchaseOrderItem item = new PurchaseOrderItem();
                item.setPurchaseOrder(po);
                item.setStockCode(itemReq.getStockCode());
                item.setName(itemReq.getName());
                item.setQuantity(itemReq.getQuantity());
                item.setUnit(itemReq.getUnit());
                item.setUnitPrice(itemReq.getUnitPrice());
                item.setTotal(itemReq.getUnitPrice().multiply(BigDecimal.valueOf(itemReq.getQuantity())));
                items.add(item);
            }
            po.setItems(items);
        }

        // totalAmount hesapla: items varsa hesapla, yoksa request'ten al
        BigDecimal calculatedTotal = calculateTotalAmount(po.getItems());
        if (calculatedTotal.compareTo(BigDecimal.ZERO) == 0 && request.getTotalAmount() != null && request.getTotalAmount().compareTo(BigDecimal.ZERO) > 0) {
            po.setTotalAmount(request.getTotalAmount());
        } else {
            po.setTotalAmount(calculatedTotal);
        }

        PurchaseOrder saved = purchaseOrderRepository.save(po);
        return mapToResponse(saved);
    }

    public List<PurchaseOrderResponse> getAllPurchaseOrders(String search, String status, Long supplierId,
                                                            LocalDate startDate, LocalDate endDate, String companyId) {
        List<PurchaseOrder> orders = purchaseOrderRepository.findByFilters(companyId, search, status, supplierId, startDate, endDate);
        return orders.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    public PurchaseOrderResponse getPurchaseOrderById(Long id, String companyId) {
        PurchaseOrder po = purchaseOrderRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase order not found with id: " + id));
        return mapToResponse(po);
    }

    @Transactional
    public PurchaseOrderResponse updatePurchaseOrder(Long id, PurchaseOrderRequest request, String companyId) {
        PurchaseOrder po = purchaseOrderRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase order not found with id: " + id));

        po.setPoNo(request.getPoNo());
        po.setSupplierId(request.getSupplierId());
        po.setSupplierName(request.getSupplierName());
        po.setSupplierCode(request.getSupplierCode());
        if (request.getOrderDate() != null) {
            po.setOrderDate(request.getOrderDate());
        }
        po.setExpectedDelivery(request.getExpectedDelivery());
        if (request.getCurrency() != null) {
            po.setCurrency(request.getCurrency());
        }
        if (request.getStatus() != null) {
            po.setStatus(request.getStatus());
        }
        po.setNote(request.getNote());

        // Mevcut item'ları temizle ve yenilerini ekle
        po.getItems().clear();
        if (request.getItems() != null) {
            for (PurchaseOrderItemRequest itemReq : request.getItems()) {
                PurchaseOrderItem item = new PurchaseOrderItem();
                item.setPurchaseOrder(po);
                item.setStockCode(itemReq.getStockCode());
                item.setName(itemReq.getName());
                item.setQuantity(itemReq.getQuantity());
                item.setUnit(itemReq.getUnit());
                item.setUnitPrice(itemReq.getUnitPrice());
                item.setTotal(itemReq.getUnitPrice().multiply(BigDecimal.valueOf(itemReq.getQuantity())));
                po.getItems().add(item);
            }
        }

        BigDecimal calculatedTotal = calculateTotalAmount(po.getItems());
        if (calculatedTotal.compareTo(BigDecimal.ZERO) == 0 && request.getTotalAmount() != null && request.getTotalAmount().compareTo(BigDecimal.ZERO) > 0) {
            po.setTotalAmount(request.getTotalAmount());
        } else {
            po.setTotalAmount(calculatedTotal);
        }

        PurchaseOrder updated = purchaseOrderRepository.save(po);
        return mapToResponse(updated);
    }

    @Transactional
    public PurchaseOrderResponse updatePurchaseOrderStatus(Long id, String newStatus, String companyId) {
        if (!VALID_STATUSES.contains(newStatus)) {
            throw new InvalidStatusTransitionException(
                    "Invalid status: " + newStatus + ". Valid statuses: " + VALID_STATUSES);
        }

        PurchaseOrder po = purchaseOrderRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase order not found with id: " + id));

        validateStatusTransition(po.getStatus(), newStatus);
        po.setStatus(newStatus);

        PurchaseOrder updated = purchaseOrderRepository.save(po);
        return mapToResponse(updated);
    }

    @Transactional
    public void deletePurchaseOrder(Long id, String companyId) {
        PurchaseOrder po = purchaseOrderRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase order not found with id: " + id));
        purchaseOrderRepository.delete(po);
    }

    private void validateStatusTransition(String currentStatus, String newStatus) {
        boolean valid = switch (currentStatus) {
            case "Beklemede" -> "Onaylandı".equals(newStatus) || "İptal".equals(newStatus);
            case "Onaylandı" -> "Teslim Edildi".equals(newStatus) || "İptal".equals(newStatus);
            case "Teslim Edildi" -> "Kapandı".equals(newStatus);
            default -> false;
        };

        if (!valid) {
            throw new InvalidStatusTransitionException(
                    String.format("Cannot transition from '%s' to '%s'", currentStatus, newStatus));
        }
    }

    private BigDecimal calculateTotalAmount(List<PurchaseOrderItem> items) {
        if (items == null || items.isEmpty()) {
            return BigDecimal.ZERO;
        }
        return items.stream()
                .map(PurchaseOrderItem::getTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private PurchaseOrderResponse mapToResponse(PurchaseOrder po) {
        PurchaseOrderResponse response = new PurchaseOrderResponse();
        response.setId(po.getId());
        response.setPoNo(po.getPoNo());
        response.setSupplierId(po.getSupplierId());
        response.setSupplierName(po.getSupplierName());
        response.setSupplierCode(po.getSupplierCode());
        response.setOrderDate(po.getOrderDate());
        response.setExpectedDelivery(po.getExpectedDelivery());
        response.setTotalAmount(po.getTotalAmount());
        response.setCurrency(po.getCurrency());
        response.setStatus(po.getStatus());
        response.setNote(po.getNote());
        response.setSourceReqNo(po.getSourceReqNo());

        if (po.getItems() != null) {
            List<PurchaseOrderItemResponse> itemResponses = po.getItems().stream()
                    .map(item -> {
                        PurchaseOrderItemResponse ir = new PurchaseOrderItemResponse();
                        ir.setId(item.getId());
                        ir.setStockCode(item.getStockCode());
                        ir.setName(item.getName());
                        ir.setQuantity(item.getQuantity());
                        ir.setUnit(item.getUnit());
                        ir.setUnitPrice(item.getUnitPrice());
                        ir.setTotal(item.getTotal());
                        return ir;
                    })
                    .collect(Collectors.toList());
            response.setItems(itemResponses);
        }

        return response;
    }
}
