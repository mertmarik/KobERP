package com.koberp.purchasing.repository;

import com.koberp.purchasing.entity.PurchaseRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PurchaseRequestRepository extends JpaRepository<PurchaseRequest, Long> {

    @Query("SELECT pr FROM PurchaseRequest pr WHERE " +
           "pr.companyId = :companyId " +
           "AND (:search IS NULL OR LOWER(pr.reqNo) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')) " +
           "OR LOWER(pr.requestedBy) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%'))) " +
           "AND (:status IS NULL OR pr.status = :status) " +
           "AND (:department IS NULL OR pr.department = :department)")
    List<PurchaseRequest> findByFilters(
            @Param("companyId") String companyId,
            @Param("search") String search,
            @Param("status") String status,
            @Param("department") String department);

    Optional<PurchaseRequest> findByIdAndCompanyId(Long id, String companyId);
    Optional<PurchaseRequest> findByReqNoAndCompanyId(String reqNo, String companyId);
}
