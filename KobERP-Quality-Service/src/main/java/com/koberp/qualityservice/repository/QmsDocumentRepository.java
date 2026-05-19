package com.koberp.qualityservice.repository;

import com.koberp.qualityservice.entity.QmsDocument;
import com.koberp.qualityservice.entity.enums.DocumentCategory;
import com.koberp.qualityservice.entity.enums.DocumentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface QmsDocumentRepository extends JpaRepository<QmsDocument, Long> {

    Optional<QmsDocument> findByDocNo(String docNo);
    Optional<QmsDocument> findByIdAndCompanyId(Long id, String companyId);

    boolean existsByDocNo(String docNo);

    long countByStatus(DocumentStatus status);

    List<QmsDocument> findByStatus(DocumentStatus status);

    List<QmsDocument> findByCategory(DocumentCategory category);

    List<QmsDocument> findByDepartment(String department);

    @Query("SELECT d FROM QmsDocument d WHERE " +
           "(:status IS NULL OR d.status = :status) AND " +
           "(:category IS NULL OR d.category = :category) AND " +
           "(:department IS NULL OR d.department = :department) AND " +
           "(:search IS NULL OR LOWER(d.title) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')) " +
           "  OR LOWER(d.docNo) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%'))) " +
           "ORDER BY d.createdAt DESC")
    List<QmsDocument> findByFilters(
            @Param("status") DocumentStatus status,
            @Param("category") DocumentCategory category,
            @Param("department") String department,
            @Param("search") String search
    );

    @Query("SELECT d FROM QmsDocument d WHERE d.companyId = :companyId AND " +
           "(:status IS NULL OR d.status = :status) AND " +
           "(:category IS NULL OR d.category = :category) AND " +
           "(:department IS NULL OR d.department = :department) AND " +
           "(:search IS NULL OR LOWER(d.title) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')) " +
           "  OR LOWER(d.docNo) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%'))) " +
           "ORDER BY d.createdAt DESC")
    List<QmsDocument> findByFiltersAndCompanyId(
            @Param("status") DocumentStatus status,
            @Param("category") DocumentCategory category,
            @Param("department") String department,
            @Param("search") String search,
            @Param("companyId") String companyId
    );

    @Query("SELECT COALESCE(MAX(CAST(SUBSTRING(d.docNo, 10) AS int)), 0) FROM QmsDocument d " +
           "WHERE d.docNo LIKE CONCAT('DOC-', :year, '-%')")
    Integer findMaxSequenceForYear(@Param("year") String year);
}
