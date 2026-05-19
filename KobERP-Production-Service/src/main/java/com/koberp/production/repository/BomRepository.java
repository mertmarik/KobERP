package com.koberp.production.repository;

import com.koberp.production.entity.Bom;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BomRepository extends JpaRepository<Bom, Long> {
    List<Bom> findByIsActiveTrue();
    List<Bom> findByIsActiveTrueAndCompanyId(String companyId);
    Optional<Bom> findByBomCode(String bomCode);
    Optional<Bom> findByIdAndIsActiveTrue(Long id);
    Optional<Bom> findByIdAndCompanyId(Long id, String companyId);
    List<Bom> findByProductStockItemIdAndIsActiveTrue(Long productStockItemId);

    @Query("SELECT COALESCE(MAX(b.id), 0) FROM Bom b")
    Long findMaxId();

    @Query("SELECT b FROM Bom b WHERE b.isActive = true AND " +
           "(LOWER(b.productName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(b.bomCode) LIKE LOWER(CONCAT('%', :search, '%')))")
    List<Bom> searchByProductNameOrCode(String search);

    @Query("SELECT b FROM Bom b WHERE b.isActive = true AND b.companyId = :companyId AND " +
           "(LOWER(b.productName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(b.bomCode) LIKE LOWER(CONCAT('%', :search, '%')))")
    List<Bom> searchByProductNameOrCodeAndCompanyId(@Param("search") String search, @Param("companyId") String companyId);
}
