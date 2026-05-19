package com.koberp.purchasing.service;

import com.koberp.purchasing.dto.*;
import com.koberp.purchasing.entity.PurchaseRequest;
import com.koberp.purchasing.entity.PurchaseRequestItem;
import com.koberp.purchasing.exception.InvalidStatusTransitionException;
import com.koberp.purchasing.exception.ResourceNotFoundException;
import com.koberp.purchasing.repository.PurchaseRequestRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PurchaseRequestService {

    private final PurchaseRequestRepository purchaseRequestRepository;

    private static final Set<String> VALID_STATUSES = Set.of("Taslak", "Onay Bekliyor", "Onaylandı", "Reddedildi", "Kapandı");

    @Transactional
    public PurchaseRequestResponse createPurchaseRequest(PurchaseRequestRequest request, String companyId) {
        PurchaseRequest pr = new PurchaseRequest();
        pr.setReqNo(request.getReqNo());
        pr.setRequestedBy(request.getRequestedBy());
        pr.setDepartment(request.getDepartment());
        pr.setNote(request.getNote());
        pr.setStatus("Taslak");
        pr.setCompanyId(companyId);

        if (request.getItems() != null) {
            List<PurchaseRequestItem> items = new ArrayList<>();
            for (PurchaseRequestItemRequest itemReq : request.getItems()) {
                PurchaseRequestItem item = new PurchaseRequestItem();
                item.setPurchaseRequest(pr);
                item.setStockCode(itemReq.getStockCode());
                item.setName(itemReq.getName());
                item.setQuantity(itemReq.getQuantity());
                item.setUnit(itemReq.getUnit());
                items.add(item);
            }
            pr.setItems(items);
        }

        PurchaseRequest saved = purchaseRequestRepository.save(pr);
        return mapToResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<PurchaseRequestResponse> getAllPurchaseRequests(String search, String status, String department, String companyId) {
        List<PurchaseRequest> requests = purchaseRequestRepository.findByFilters(companyId, search, status, department);
        return requests.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    public PurchaseRequestResponse getPurchaseRequestById(Long id, String companyId) {
        PurchaseRequest pr = purchaseRequestRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase request not found with id: " + id));
        return mapToResponse(pr);
    }

    @Transactional
    public PurchaseRequestResponse updatePurchaseRequest(Long id, PurchaseRequestRequest request, String companyId) {
        PurchaseRequest pr = purchaseRequestRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase request not found with id: " + id));

        pr.setReqNo(request.getReqNo());
        pr.setRequestedBy(request.getRequestedBy());
        pr.setDepartment(request.getDepartment());
        pr.setNote(request.getNote());

        pr.getItems().clear();
        if (request.getItems() != null) {
            for (PurchaseRequestItemRequest itemReq : request.getItems()) {
                PurchaseRequestItem item = new PurchaseRequestItem();
                item.setPurchaseRequest(pr);
                item.setStockCode(itemReq.getStockCode());
                item.setName(itemReq.getName());
                item.setQuantity(itemReq.getQuantity());
                item.setUnit(itemReq.getUnit());
                pr.getItems().add(item);
            }
        }

        PurchaseRequest updated = purchaseRequestRepository.save(pr);
        return mapToResponse(updated);
    }

    @Transactional
    public PurchaseRequestResponse updatePurchaseRequestStatus(Long id, String newStatus, String companyId) {
        if (!VALID_STATUSES.contains(newStatus)) {
            throw new InvalidStatusTransitionException(
                    "Invalid status: " + newStatus + ". Valid statuses: " + VALID_STATUSES);
        }

        PurchaseRequest pr = purchaseRequestRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase request not found with id: " + id));

        validateStatusTransition(pr.getStatus(), newStatus);
        pr.setStatus(newStatus);

        PurchaseRequest updated = purchaseRequestRepository.save(pr);
        return mapToResponse(updated);
    }

    @Transactional
    public void deletePurchaseRequest(Long id, String companyId) {
        PurchaseRequest pr = purchaseRequestRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase request not found with id: " + id));
        purchaseRequestRepository.delete(pr);
    }

    private void validateStatusTransition(String currentStatus, String newStatus) {
        boolean valid = switch (currentStatus) {
            case "Taslak" -> "Onay Bekliyor".equals(newStatus);
            case "Onay Bekliyor" -> "Onaylandı".equals(newStatus) || "Reddedildi".equals(newStatus);
            case "Onaylandı" -> "Kapandı".equals(newStatus);
            default -> false;
        };

        if (!valid) {
            throw new InvalidStatusTransitionException(
                    String.format("Cannot transition from '%s' to '%s'", currentStatus, newStatus));
        }
    }

    private PurchaseRequestResponse mapToResponse(PurchaseRequest pr) {
        PurchaseRequestResponse response = new PurchaseRequestResponse();
        response.setId(pr.getId());
        response.setReqNo(pr.getReqNo());
        response.setRequestedBy(pr.getRequestedBy());
        response.setDepartment(pr.getDepartment());
        response.setDate(pr.getRequestDate());
        response.setStatus(pr.getStatus());
        response.setNote(pr.getNote());

        if (pr.getItems() != null) {
            List<PurchaseRequestItemResponse> itemResponses = pr.getItems().stream()
                    .map(item -> {
                        PurchaseRequestItemResponse ir = new PurchaseRequestItemResponse();
                        ir.setId(item.getId());
                        ir.setStockCode(item.getStockCode());
                        ir.setName(item.getName());
                        ir.setQuantity(item.getQuantity());
                        ir.setUnit(item.getUnit());
                        return ir;
                    })
                    .collect(Collectors.toList());
            response.setItems(itemResponses);
        }

        return response;
    }
}
