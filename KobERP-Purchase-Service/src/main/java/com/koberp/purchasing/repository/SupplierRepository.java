package com.koberp.purchasing.repository;

import com.koberp.purchasing.entity.Supplier;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SupplierRepository extends JpaRepository<Supplier, Long> {

    @Query("SELECT s FROM Supplier s WHERE " +
           "s.companyId = :companyId " +
           "AND (:search IS NULL OR LOWER(s.name) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')) " +
           "OR LOWER(s.code) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')))")
    List<Supplier> findBySearch(@Param("companyId") String companyId, @Param("search") String search);

    List<Supplier> findByIsActiveAndCompanyId(Boolean isActive, String companyId);
    Optional<Supplier> findByIdAndCompanyId(Long id, String companyId);
}
