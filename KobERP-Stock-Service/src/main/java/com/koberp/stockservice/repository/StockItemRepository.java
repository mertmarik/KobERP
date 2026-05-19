package com.koberp.stockservice.repository;

import com.koberp.stockservice.entity.StockItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface StockItemRepository extends JpaRepository<StockItem, Long> {

    Optional<StockItem> findByIdAndIsActiveTrueAndCompanyId(Long id, String companyId);
    Optional<StockItem> findByIdAndIsActiveTrue(Long id);

    List<StockItem> findByIsActiveTrueAndCompanyId(String companyId);

    List<StockItem> findByNameContainingIgnoreCaseAndIsActiveTrueAndCompanyId(String name, String companyId);

    Optional<StockItem> findByBarcodeAndIsActiveTrueAndCompanyId(String barcode, String companyId);

    List<StockItem> findByTypeAndIsActiveTrueAndCompanyId(String type, String companyId);

    List<StockItem> findBySupplierAndIsActiveTrueAndCompanyId(String supplier, String companyId);

    @Query("SELECT COALESCE(MAX(s.id), 0) FROM StockItem s")
    Long findMaxId();

    @Query("SELECT s FROM StockItem s WHERE s.quantity < s.minStockLevel AND s.isActive = true AND s.companyId = :companyId")
    List<StockItem> findLowStockItems(@Param("companyId") String companyId);

    @Query("SELECT s FROM StockItem s WHERE s.quantity > s.maxStockLevel AND s.isActive = true AND s.companyId = :companyId")
    List<StockItem> findOverStockItems(@Param("companyId") String companyId);

    List<StockItem> findByLocationAndIsActiveTrueAndCompanyId(String location, String companyId);

    List<StockItem> findByProductTypeAndIsActiveTrueAndCompanyId(String productType, String companyId);

    @Query("SELECT s FROM StockItem s WHERE s.isActive = true AND s.companyId = :companyId AND (s.productType = :productType OR (:productType IS NULL))")
    List<StockItem> findByProductTypeFilterAndIsActiveTrueAndCompanyId(String productType, @Param("companyId") String companyId);
}
