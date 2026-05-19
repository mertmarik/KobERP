package com.koberp.purchasing.service;

import com.koberp.purchasing.dto.SupplierRequest;
import com.koberp.purchasing.dto.SupplierResponse;
import com.koberp.purchasing.entity.Supplier;
import com.koberp.purchasing.exception.ResourceNotFoundException;
import com.koberp.purchasing.repository.PurchaseOrderRepository;
import com.koberp.purchasing.repository.SupplierRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SupplierService {

    private final SupplierRepository supplierRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;

    @Transactional
    public SupplierResponse createSupplier(SupplierRequest request, String companyId) {
        Supplier supplier = new Supplier();
        supplier.setCode(request.getCode());
        supplier.setName(request.getName());
        supplier.setSector(request.getSector());
        supplier.setContact(request.getContact());
        supplier.setPhone(request.getPhone());
        supplier.setEmail(request.getEmail());
        supplier.setCity(request.getCity());
        supplier.setIsActive(request.getIsActive() != null ? request.getIsActive() : true);
        supplier.setCompanyId(companyId);

        Supplier saved = supplierRepository.save(supplier);
        return mapToResponse(saved);
    }

    public List<SupplierResponse> getAllSuppliers(String search, String companyId) {
        List<Supplier> suppliers = supplierRepository.findBySearch(companyId, search);
        return suppliers.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    public SupplierResponse getSupplierById(Long id, String companyId) {
        Supplier supplier = supplierRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with id: " + id));
        return mapToResponse(supplier);
    }

    @Transactional
    public SupplierResponse updateSupplier(Long id, SupplierRequest request, String companyId) {
        Supplier supplier = supplierRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with id: " + id));

        supplier.setCode(request.getCode());
        supplier.setName(request.getName());
        supplier.setSector(request.getSector());
        supplier.setContact(request.getContact());
        supplier.setPhone(request.getPhone());
        supplier.setEmail(request.getEmail());
        supplier.setCity(request.getCity());
        if (request.getIsActive() != null) {
            supplier.setIsActive(request.getIsActive());
        }

        Supplier updated = supplierRepository.save(supplier);
        return mapToResponse(updated);
    }

    @Transactional
    public SupplierResponse updateSupplierStatus(Long id, Boolean isActive, String companyId) {
        Supplier supplier = supplierRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with id: " + id));
        supplier.setIsActive(isActive);
        Supplier updated = supplierRepository.save(supplier);
        return mapToResponse(updated);
    }

    @Transactional
    public void deleteSupplier(Long id, String companyId) {
        Supplier supplier = supplierRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with id: " + id));
        supplierRepository.delete(supplier);
    }

    private SupplierResponse mapToResponse(Supplier supplier) {
        SupplierResponse response = new SupplierResponse();
        response.setId(supplier.getId());
        response.setCode(supplier.getCode());
        response.setName(supplier.getName());
        response.setSector(supplier.getSector());
        response.setContact(supplier.getContact());
        response.setPhone(supplier.getPhone());
        response.setEmail(supplier.getEmail());
        response.setCity(supplier.getCity());
        response.setIsActive(supplier.getIsActive());
        response.setTotalOrders(purchaseOrderRepository.countBySupplierId(supplier.getId()));
        response.setTotalSpent(purchaseOrderRepository.sumTotalAmountBySupplierId(supplier.getId()));
        return response;
    }
}
