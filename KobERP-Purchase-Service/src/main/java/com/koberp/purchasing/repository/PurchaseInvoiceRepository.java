package com.koberp.purchasing.repository;

import com.koberp.purchasing.entity.PurchaseInvoice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface PurchaseInvoiceRepository extends JpaRepository<PurchaseInvoice, Long> {

    @Query("SELECT pi FROM PurchaseInvoice pi WHERE " +
           "pi.companyId = :companyId " +
           "AND (:search IS NULL OR LOWER(pi.invoiceNo) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')) " +
           "OR LOWER(pi.poNo) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')) " +
           "OR LOWER(pi.supplierName) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%'))) " +
           "AND (:supplierId IS NULL OR pi.supplierId = :supplierId) " +
           "AND (:startDate IS NULL OR pi.invoiceDate >= :startDate) " +
           "AND (:endDate IS NULL OR pi.invoiceDate <= :endDate)")
    List<PurchaseInvoice> findByFilters(
            @Param("companyId") String companyId,
            @Param("search") String search,
            @Param("supplierId") Long supplierId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);

    List<PurchaseInvoice> findByPoNo(String poNo);
    Optional<PurchaseInvoice> findByIdAndCompanyId(Long id, String companyId);
}
