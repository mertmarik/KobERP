package com.koberp.purchasing.repository;

import com.koberp.purchasing.entity.PurchaseOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, Long> {

    Optional<PurchaseOrder> findByPoNo(String poNo);
    Optional<PurchaseOrder> findByIdAndCompanyId(Long id, String companyId);

    @Query("SELECT po FROM PurchaseOrder po WHERE " +
           "po.companyId = :companyId " +
           "AND (:search IS NULL OR LOWER(po.poNo) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')) " +
           "OR LOWER(po.supplierName) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%'))) " +
           "AND (:status IS NULL OR po.status = :status) " +
           "AND (:supplierId IS NULL OR po.supplierId = :supplierId) " +
           "AND (:startDate IS NULL OR po.orderDate >= :startDate) " +
           "AND (:endDate IS NULL OR po.orderDate <= :endDate)")
    List<PurchaseOrder> findByFilters(
            @Param("companyId") String companyId,
            @Param("search") String search,
            @Param("status") String status,
            @Param("supplierId") Long supplierId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate);

    List<PurchaseOrder> findBySupplierId(Long supplierId);

    @Query("SELECT COUNT(po) FROM PurchaseOrder po WHERE po.supplierId = :supplierId")
    Long countBySupplierId(@Param("supplierId") Long supplierId);

    @Query("SELECT COALESCE(SUM(po.totalAmount), 0) FROM PurchaseOrder po WHERE po.supplierId = :supplierId")
    BigDecimal sumTotalAmountBySupplierId(@Param("supplierId") Long supplierId);
}
