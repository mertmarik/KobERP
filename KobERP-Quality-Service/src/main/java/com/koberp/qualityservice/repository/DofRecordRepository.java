package com.koberp.qualityservice.repository;

import com.koberp.qualityservice.entity.DofRecord;
import com.koberp.qualityservice.entity.enums.DofSeverity;
import com.koberp.qualityservice.entity.enums.DofStatus;
import com.koberp.qualityservice.entity.enums.DofType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DofRecordRepository extends JpaRepository<DofRecord, Long> {

    Optional<DofRecord> findByDofNo(String dofNo);
    Optional<DofRecord> findByIdAndCompanyId(Long id, String companyId);

    boolean existsByDofNo(String dofNo);

    long countByStatus(DofStatus status);

    long countBySeverity(DofSeverity severity);

    @Query("SELECT d FROM DofRecord d WHERE " +
           "(:status IS NULL OR d.status = :status) AND " +
           "(:severity IS NULL OR d.severity = :severity) AND " +
           "(:dofType IS NULL OR d.dofType = :dofType) AND " +
           "(:department IS NULL OR d.department = :department) AND " +
           "(:search IS NULL OR LOWER(d.title) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')) " +
           "  OR LOWER(d.dofNo) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%'))) " +
           "ORDER BY d.createdAt DESC")
    List<DofRecord> findByFilters(
            @Param("status") DofStatus status,
            @Param("severity") DofSeverity severity,
            @Param("dofType") DofType dofType,
            @Param("department") String department,
            @Param("search") String search
    );

    @Query("SELECT d FROM DofRecord d WHERE d.companyId = :companyId AND " +
           "(:status IS NULL OR d.status = :status) AND " +
           "(:severity IS NULL OR d.severity = :severity) AND " +
           "(:dofType IS NULL OR d.dofType = :dofType) AND " +
           "(:department IS NULL OR d.department = :department) AND " +
           "(:search IS NULL OR LOWER(d.title) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')) " +
           "  OR LOWER(d.dofNo) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%'))) " +
           "ORDER BY d.createdAt DESC")
    List<DofRecord> findByFiltersAndCompanyId(
            @Param("status") DofStatus status,
            @Param("severity") DofSeverity severity,
            @Param("dofType") DofType dofType,
            @Param("department") String department,
            @Param("search") String search,
            @Param("companyId") String companyId
    );

    @Query("SELECT COALESCE(MAX(CAST(SUBSTRING(d.dofNo, 10) AS int)), 0) FROM DofRecord d " +
           "WHERE d.dofNo LIKE CONCAT('DOF-', :year, '-%')")
    Integer findMaxSequenceForYear(@Param("year") String year);
}
