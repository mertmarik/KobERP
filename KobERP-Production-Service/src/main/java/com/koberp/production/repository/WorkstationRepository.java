package com.koberp.production.repository;

import com.koberp.production.entity.Workstation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WorkstationRepository extends JpaRepository<Workstation, Long> {
    List<Workstation> findByIsActiveTrue();
    List<Workstation> findByIsActiveTrueAndCompanyId(String companyId);
    Optional<Workstation> findByCode(String code);
    Optional<Workstation> findByIdAndIsActiveTrue(Long id);
    Optional<Workstation> findByIdAndCompanyId(Long id, String companyId);

    @Query("SELECT COALESCE(MAX(w.id), 0) FROM Workstation w")
    Long findMaxId();

    @Query("SELECT w FROM Workstation w WHERE w.isActive = true AND " +
           "(LOWER(w.name) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(w.code) LIKE LOWER(CONCAT('%', :search, '%')))")
    List<Workstation> searchByNameOrCode(String search);

    @Query("SELECT w FROM Workstation w WHERE w.isActive = true AND w.companyId = :companyId AND " +
           "(LOWER(w.name) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(w.code) LIKE LOWER(CONCAT('%', :search, '%')))")
    List<Workstation> searchByNameOrCodeAndCompanyId(@Param("search") String search, @Param("companyId") String companyId);
}
