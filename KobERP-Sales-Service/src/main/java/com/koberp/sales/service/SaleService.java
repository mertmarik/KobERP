package com.koberp.sales.service;

import com.koberp.sales.client.StockServiceClient;
import com.koberp.sales.dto.SaleRequest;
import com.koberp.sales.dto.SaleResponse;
import com.koberp.sales.entity.Sale;
import com.koberp.sales.exception.InsufficientStockException;
import com.koberp.sales.exception.ResourceNotFoundException;
import com.koberp.sales.repository.SaleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SaleService {

    private final SaleRepository saleRepository;
    private final StockServiceClient stockServiceClient;

    @Transactional
    public SaleResponse createSale(SaleRequest request, String bearerToken, String companyId) {
        int saleQuantity = parseSaleQuantity(request.getSaleQuantity());

        // Stok kontrolü — Stock-Service HTTP
        int availableQty = stockServiceClient.getQuantity(request.getStockId(), bearerToken, companyId);
        if (availableQty < saleQuantity) {
            throw new InsufficientStockException(
                    String.format("Yetersiz stok. Mevcut: %d, İstenen: %d", availableQty, saleQuantity));
        }

        // Satışı kaydet
        Sale sale = new Sale();
        sale.setStockId(request.getStockId());
        sale.setSalePrice(request.getSalePrice());
        sale.setProfit(request.getProfit());
        sale.setLastSaleDate(request.getLastSaleDate() != null ? request.getLastSaleDate() : LocalDate.now());
        sale.setSaleQuantity(request.getSaleQuantity());
        sale.setDocumentUploaded(request.getDocumentUploaded() != null ? request.getDocumentUploaded() : false);
        sale.setCustomerName(request.getCustomerName());
        sale.setCustomerPhone(request.getCustomerPhone());
        sale.setSalesRep(request.getSalesRep());
        sale.setCompanyId(companyId);
        Sale savedSale = saleRepository.save(sale);

        // Stok düş — Stock-Service HTTP
        stockServiceClient.decrease(request.getStockId(), saleQuantity,
                "SAL-" + savedSale.getId(), bearerToken, companyId);

        return mapToResponse(savedSale);
    }

    public List<SaleResponse> getAllSales(String companyId) {
        return saleRepository.findByCompanyId(companyId).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public SaleResponse getSaleById(Long id, String companyId) {
        Sale sale = saleRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Sale not found with id: " + id));
        return mapToResponse(sale);
    }

    @Transactional
    public SaleResponse updateSale(Long id, SaleRequest request, String bearerToken, String companyId) {
        Sale existingSale = saleRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Sale not found with id: " + id));

        int oldQuantity = parseSaleQuantity(existingSale.getSaleQuantity());
        int newQuantity = parseSaleQuantity(request.getSaleQuantity());

        // Eski stoku geri ekle
        stockServiceClient.increase(existingSale.getStockId(), oldQuantity,
                "SAL-UPDATE-" + id, bearerToken, companyId);

        // Yeni stok kontrolü
        int availableQty = stockServiceClient.getQuantity(request.getStockId(), bearerToken, companyId);
        if (availableQty < newQuantity) {
            // Rollback: eski stoku tekrar düş
            stockServiceClient.decrease(existingSale.getStockId(), oldQuantity,
                    "SAL-UPDATE-ROLLBACK-" + id, bearerToken, companyId);
            throw new InsufficientStockException(
                    String.format("Yetersiz stok. Mevcut: %d, İstenen: %d", availableQty, newQuantity));
        }

        existingSale.setStockId(request.getStockId());
        existingSale.setSalePrice(request.getSalePrice());
        existingSale.setProfit(request.getProfit());
        existingSale.setLastSaleDate(request.getLastSaleDate() != null ? request.getLastSaleDate() : existingSale.getLastSaleDate());
        existingSale.setSaleQuantity(request.getSaleQuantity());
        existingSale.setDocumentUploaded(request.getDocumentUploaded() != null ? request.getDocumentUploaded() : existingSale.getDocumentUploaded());
        existingSale.setCustomerName(request.getCustomerName());
        existingSale.setCustomerPhone(request.getCustomerPhone());
        existingSale.setSalesRep(request.getSalesRep());
        Sale updatedSale = saleRepository.save(existingSale);

        // Yeni stok düş
        stockServiceClient.decrease(request.getStockId(), newQuantity,
                "SAL-UPDATE-" + id, bearerToken, companyId);

        return mapToResponse(updatedSale);
    }

    @Transactional
    public void deleteSale(Long id, String bearerToken, String companyId) {
        Sale sale = saleRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Sale not found with id: " + id));
        int saleQuantity = parseSaleQuantity(sale.getSaleQuantity());
        saleRepository.delete(sale);

        // Stok geri ekle — Stock-Service HTTP
        stockServiceClient.increase(sale.getStockId(), saleQuantity,
                "SAL-DELETE-" + id, bearerToken, companyId);
    }

    private int parseSaleQuantity(String saleQuantity) {
        try {
            return Integer.parseInt(saleQuantity);
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Invalid sale quantity format: " + saleQuantity);
        }
    }

    private SaleResponse mapToResponse(Sale sale) {
        SaleResponse response = new SaleResponse();
        response.setId(sale.getId());
        response.setStockId(sale.getStockId());
        response.setSalePrice(sale.getSalePrice());
        response.setProfit(sale.getProfit());
        response.setLastSaleDate(sale.getLastSaleDate());
        response.setSaleQuantity(sale.getSaleQuantity());
        response.setDocumentUploaded(sale.getDocumentUploaded());
        response.setCustomerName(sale.getCustomerName());
        response.setCustomerPhone(sale.getCustomerPhone());
        response.setSalesRep(sale.getSalesRep());
        return response;
    }
}
