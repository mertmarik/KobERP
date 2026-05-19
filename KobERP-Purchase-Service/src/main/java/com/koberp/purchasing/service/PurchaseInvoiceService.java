package com.koberp.purchasing.service;

import com.koberp.purchasing.dto.PurchaseInvoiceRequest;
import com.koberp.purchasing.dto.PurchaseInvoiceResponse;
import com.koberp.purchasing.entity.PurchaseInvoice;
import com.koberp.purchasing.entity.PurchaseOrder;
import com.koberp.purchasing.entity.PurchaseRequest;
import com.koberp.purchasing.exception.ResourceNotFoundException;
import com.koberp.purchasing.repository.PurchaseInvoiceRepository;
import com.koberp.purchasing.repository.PurchaseOrderRepository;
import com.koberp.purchasing.repository.PurchaseRequestRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PurchaseInvoiceService {

    private final PurchaseInvoiceRepository purchaseInvoiceRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final PurchaseRequestRepository purchaseRequestRepository;

    @Transactional
    public PurchaseInvoiceResponse createPurchaseInvoice(PurchaseInvoiceRequest request, String companyId) {
        PurchaseInvoice invoice = new PurchaseInvoice();
        invoice.setInvoiceNo(request.getInvoiceNo());
        invoice.setPoNo(request.getPoNo());
        invoice.setSupplierId(request.getSupplierId());
        invoice.setSupplierName(request.getSupplierName());
        invoice.setInvoiceDate(request.getDate() != null ? request.getDate() : LocalDate.now());
        invoice.setInvoiceAmount(request.getInvoiceAmount());
        invoice.setCompanyId(companyId);

        // PO eşleştirme ve tutar hesaplama
        matchWithPurchaseOrder(invoice);

        // PO bulunduysa: siparişi ve bağlı talebi kapat
        if (!"Bekliyor".equals(invoice.getStatus())) {
            closeChain(invoice.getPoNo(), companyId);
        }

        PurchaseInvoice saved = purchaseInvoiceRepository.save(invoice);
        return mapToResponse(saved);
    }

    @Transactional
    public List<PurchaseInvoiceResponse> getAllPurchaseInvoices(String search, Long supplierId,
                                                                LocalDate startDate, LocalDate endDate, String companyId) {
        List<PurchaseInvoice> invoices = purchaseInvoiceRepository.findByFilters(companyId, search, supplierId, startDate, endDate);
        // Tutarları güncelle (zinciri kapatma)
        invoices.forEach(inv -> {
            recalculateAmounts(inv);
            purchaseInvoiceRepository.save(inv);
        });
        return invoices.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    public PurchaseInvoiceResponse getPurchaseInvoiceById(Long id, String companyId) {
        PurchaseInvoice invoice = purchaseInvoiceRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase invoice not found with id: " + id));
        return mapToResponse(invoice);
    }

    @Transactional
    public PurchaseInvoiceResponse updatePurchaseInvoice(Long id, PurchaseInvoiceRequest request, String companyId) {
        PurchaseInvoice invoice = purchaseInvoiceRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase invoice not found with id: " + id));

        invoice.setInvoiceNo(request.getInvoiceNo());
        invoice.setPoNo(request.getPoNo());
        invoice.setSupplierId(request.getSupplierId());
        invoice.setSupplierName(request.getSupplierName());
        if (request.getDate() != null) {
            invoice.setInvoiceDate(request.getDate());
        }
        invoice.setInvoiceAmount(request.getInvoiceAmount());

        matchWithPurchaseOrder(invoice);

        PurchaseInvoice updated = purchaseInvoiceRepository.save(invoice);
        return mapToResponse(updated);
    }

    @Transactional
    public PurchaseInvoiceResponse matchInvoice(Long id) {
        PurchaseInvoice invoice = purchaseInvoiceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase invoice not found with id: " + id));

        matchWithPurchaseOrder(invoice);

        PurchaseInvoice updated = purchaseInvoiceRepository.save(invoice);
        return mapToResponse(updated);
    }

    @Transactional
    public void deletePurchaseInvoice(Long id, String companyId) {
        PurchaseInvoice invoice = purchaseInvoiceRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Purchase invoice not found with id: " + id));
        purchaseInvoiceRepository.delete(invoice);
    }

    /** Tutar ve status hesapla — GET listesinde çağrılır, zinciri kapatmaz */
    private void recalculateAmounts(PurchaseInvoice invoice) {
        if (invoice.getPoNo() == null || invoice.getPoNo().isBlank()) {
            invoice.setPoAmount(BigDecimal.ZERO);
            invoice.setDiff(BigDecimal.ZERO);
            return;
        }
        purchaseOrderRepository.findByPoNo(invoice.getPoNo()).ifPresent(po -> {
            invoice.setPoAmount(po.getTotalAmount());
            invoice.setDiff(invoice.getInvoiceAmount().subtract(po.getTotalAmount()));
        });
    }

    /** Tutar, diff ve invoice status hesapla — POST/PUT sırasında çağrılır */
    private void matchWithPurchaseOrder(PurchaseInvoice invoice) {
        if (invoice.getPoNo() == null || invoice.getPoNo().isBlank()) {
            invoice.setPoAmount(BigDecimal.ZERO);
            invoice.setDiff(BigDecimal.ZERO);
            invoice.setStatus("Bekliyor");
            return;
        }

        PurchaseOrder po = purchaseOrderRepository.findByPoNo(invoice.getPoNo()).orElse(null);
        if (po == null) {
            invoice.setPoAmount(BigDecimal.ZERO);
            invoice.setDiff(BigDecimal.ZERO);
            invoice.setStatus("Bekliyor");
            return;
        }

        invoice.setPoAmount(po.getTotalAmount());
        BigDecimal diff = invoice.getInvoiceAmount().subtract(po.getTotalAmount());
        invoice.setDiff(diff);
        invoice.setStatus(diff.compareTo(BigDecimal.ZERO) == 0 ? "Eşleşti" : "Fark Var");
    }

    /** Fatura eşleşince PO'yu ve kaynak talebi "Kapandı" yap */
    private void closeChain(String poNo, String companyId) {
        purchaseOrderRepository.findByPoNo(poNo).ifPresent(po -> {
            po.setStatus("Kapandı");
            purchaseOrderRepository.save(po);

            if (po.getSourceReqNo() != null && !po.getSourceReqNo().isBlank()) {
                purchaseRequestRepository.findByReqNoAndCompanyId(po.getSourceReqNo(), companyId)
                        .ifPresent(req -> {
                            req.setStatus("Kapandı");
                            purchaseRequestRepository.save(req);
                        });
            }
        });
    }

    private PurchaseInvoiceResponse mapToResponse(PurchaseInvoice invoice) {
        PurchaseInvoiceResponse response = new PurchaseInvoiceResponse();
        response.setId(invoice.getId());
        response.setInvoiceNo(invoice.getInvoiceNo());
        response.setPoNo(invoice.getPoNo());
        response.setSupplierName(invoice.getSupplierName());
        response.setDate(invoice.getInvoiceDate());
        response.setInvoiceAmount(invoice.getInvoiceAmount());
        response.setPoAmount(invoice.getPoAmount());
        response.setDiff(invoice.getDiff());
        response.setStatus(invoice.getStatus());
        return response;
    }
}
