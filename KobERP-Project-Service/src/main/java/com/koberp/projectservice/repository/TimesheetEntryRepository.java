package com.koberp.projectservice.repository;

import com.koberp.projectservice.entity.TimesheetEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Repository
public interface TimesheetEntryRepository extends JpaRepository<TimesheetEntry, Long> {

    List<TimesheetEntry> findByProjectId(Long projectId);

    List<TimesheetEntry> findByEmployeeId(Long employeeId);

    List<TimesheetEntry> findByEmployeeIdAndWorkDateBetween(Long employeeId, LocalDate startDate, LocalDate endDate);

    List<TimesheetEntry> findByProjectIdAndStatus(Long projectId, TimesheetEntry.TimesheetStatus status);

    List<TimesheetEntry> findByStatus(TimesheetEntry.TimesheetStatus status);

    List<TimesheetEntry> findByProjectIdAndWorkDateBetween(Long projectId, LocalDate startDate, LocalDate endDate);

    @Query("SELECT t FROM TimesheetEntry t WHERE t.projectId IN (SELECT p.id FROM Project p WHERE p.companyId = :companyId) ORDER BY t.workDate DESC")
    List<TimesheetEntry> findAllByCompanyId(@Param("companyId") String companyId);

    @Query("SELECT t FROM TimesheetEntry t WHERE t.employeeId = :employeeId AND t.projectId IN (SELECT p.id FROM Project p WHERE p.companyId = :companyId)")
    List<TimesheetEntry> findByEmployeeIdAndCompanyId(@Param("employeeId") Long employeeId, @Param("companyId") String companyId);

    @Query("SELECT t FROM TimesheetEntry t WHERE t.employeeId = :employeeId AND t.workDate BETWEEN :startDate AND :endDate AND t.projectId IN (SELECT p.id FROM Project p WHERE p.companyId = :companyId)")
    List<TimesheetEntry> findByEmployeeIdAndWorkDateBetweenAndCompanyId(@Param("employeeId") Long employeeId, @Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate, @Param("companyId") String companyId);

    @Query("SELECT t FROM TimesheetEntry t WHERE t.status = 'PENDING_APPROVAL' AND t.projectId IN " +
           "(SELECT p.id FROM Project p WHERE p.projectManagerId = :managerId AND p.companyId = :companyId)")
    List<TimesheetEntry> findPendingApprovalsByManagerIdAndCompanyId(@Param("managerId") Long managerId, @Param("companyId") String companyId);

    @Query("SELECT t FROM TimesheetEntry t WHERE t.status = 'PENDING_APPROVAL' AND t.projectId IN " +
           "(SELECT p.id FROM Project p WHERE p.companyId = :companyId) ORDER BY t.workDate DESC")
    List<TimesheetEntry> findAllPendingApprovalsByCompanyId(@Param("companyId") String companyId);

    @Query("SELECT t FROM TimesheetEntry t WHERE t.projectId = :projectId AND t.projectId IN (SELECT p.id FROM Project p WHERE p.companyId = :companyId)")
    List<TimesheetEntry> findByProjectIdAndCompanyId(@Param("projectId") Long projectId, @Param("companyId") String companyId);

    @Query("SELECT t FROM TimesheetEntry t WHERE t.projectId = :projectId AND t.workDate BETWEEN :startDate AND :endDate AND t.projectId IN (SELECT p.id FROM Project p WHERE p.companyId = :companyId)")
    List<TimesheetEntry> findByProjectIdAndWorkDateBetweenAndCompanyId(@Param("projectId") Long projectId, @Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate, @Param("companyId") String companyId);

    @Query("SELECT t FROM TimesheetEntry t WHERE t.status = 'PENDING_APPROVAL' AND t.projectId IN " +
           "(SELECT p.id FROM Project p WHERE p.projectManagerId = :managerId)")
    List<TimesheetEntry> findPendingApprovalsByManagerId(@Param("managerId") Long managerId);

    @Query("SELECT COALESCE(SUM(t.hoursWorked), 0) FROM TimesheetEntry t WHERE t.projectId = :projectId AND t.status = 'APPROVED'")
    BigDecimal sumApprovedHoursByProjectId(@Param("projectId") Long projectId);

    @Query("SELECT COALESCE(SUM(t.totalCost), 0) FROM TimesheetEntry t WHERE t.projectId = :projectId AND t.status = 'APPROVED'")
    BigDecimal sumApprovedCostByProjectId(@Param("projectId") Long projectId);

    @Query("SELECT COALESCE(SUM(t.hoursWorked), 0) FROM TimesheetEntry t WHERE t.employeeId = :employeeId AND t.status = 'APPROVED'")
    BigDecimal sumApprovedHoursByEmployeeId(@Param("employeeId") Long employeeId);

    @Query("SELECT COUNT(DISTINCT t.projectId) FROM TimesheetEntry t WHERE t.employeeId = :employeeId AND t.status = 'APPROVED'")
    Long countDistinctProjectsByEmployeeId(@Param("employeeId") Long employeeId);

    @Query("SELECT COUNT(t) FROM TimesheetEntry t WHERE t.employeeId = :employeeId AND t.status = 'APPROVED'")
    Long countApprovedByEmployeeId(@Param("employeeId") Long employeeId);

    @Query("SELECT COUNT(t) FROM TimesheetEntry t WHERE t.employeeId = :employeeId AND t.status IN ('APPROVED', 'REJECTED')")
    Long countReviewedByEmployeeId(@Param("employeeId") Long employeeId);

    @Query("SELECT t.employeeId, t.employeeName, COALESCE(SUM(t.hoursWorked), 0), COALESCE(SUM(t.totalCost), 0) " +
           "FROM TimesheetEntry t WHERE t.projectId = :projectId AND t.status = 'APPROVED' " +
           "GROUP BY t.employeeId, t.employeeName")
    List<Object[]> getTeamCostBreakdown(@Param("projectId") Long projectId);
}
