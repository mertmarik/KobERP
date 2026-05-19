package com.koberp.production.repository;

import com.koberp.production.entity.ProductionOrder;
import com.koberp.production.entity.ProductionOrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProductionOrderRepository extends JpaRepository<ProductionOrder, Long>,
        JpaSpecificationExecutor<ProductionOrder> {

    Optional<ProductionOrder> findByOrderNo(String orderNo);
    List<ProductionOrder> findByStatus(ProductionOrderStatus status);
    List<ProductionOrder> findByStatusAndCompanyId(ProductionOrderStatus status, String companyId);
    List<ProductionOrder> findAllByCompanyId(String companyId);
    Optional<ProductionOrder> findByIdAndCompanyId(Long id, String companyId);

    @Query("SELECT COALESCE(MAX(CAST(SUBSTRING(po.orderNo, 10) AS int)), 0) " +
           "FROM ProductionOrder po WHERE po.orderNo LIKE :prefix%")
    int findMaxSequenceByPrefix(String prefix);

    @Query("SELECT po FROM ProductionOrder po WHERE " +
           "LOWER(po.orderNo) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(po.productName) LIKE LOWER(CONCAT('%', :search, '%'))")
    List<ProductionOrder> searchByOrderNoOrProductName(String search);

    @Query("SELECT po FROM ProductionOrder po WHERE po.companyId = :companyId AND (" +
           "LOWER(po.orderNo) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(po.productName) LIKE LOWER(CONCAT('%', :search, '%')))")
    List<ProductionOrder> searchByOrderNoOrProductNameAndCompanyId(@Param("search") String search, @Param("companyId") String companyId);
}
