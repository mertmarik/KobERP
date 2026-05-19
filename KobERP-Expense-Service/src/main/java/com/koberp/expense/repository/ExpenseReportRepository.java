package com.koberp.expense.repository;

import com.koberp.expense.entity.ExpenseReport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface ExpenseReportRepository extends JpaRepository<ExpenseReport, Long> {

    List<ExpenseReport> findByEmployeeIdAndCompanyIdOrderByCreatedAtDesc(String employeeId, String companyId);

    Optional<ExpenseReport> findByIdAndCompanyId(Long id, String companyId);

    @Query("SELECT er FROM ExpenseReport er WHERE " +
           "er.companyId = :companyId AND " +
           "(CAST(:search AS string) IS NULL OR LOWER(er.title) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')) " +
           "OR LOWER(er.employeeName) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')) " +
           "OR LOWER(er.reportNo) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%'))) " +
           "AND (CAST(:status AS string) IS NULL OR er.status = :status) " +
           "AND (CAST(:departmentId AS string) IS NULL OR er.departmentId = :departmentId) " +
           "AND (CAST(:employeeId AS string) IS NULL OR er.employeeId = :employeeId) " +
           "ORDER BY er.createdAt DESC")
    List<ExpenseReport> findByFilters(
            @Param("companyId") String companyId,
            @Param("search") String search,
            @Param("status") String status,
            @Param("departmentId") String departmentId,
            @Param("employeeId") String employeeId);

    @Query("SELECT er FROM ExpenseReport er WHERE er.status IN ('ONAY_BEKLIYOR', 'YONETICI_ONAYLADI', 'MUHASEBE_ONAYLADI') AND er.companyId = :companyId ORDER BY er.submittedAt ASC")
    List<ExpenseReport> findPendingApprovalByCompanyId(@Param("companyId") String companyId);

    @Query("SELECT er FROM ExpenseReport er WHERE er.status IN ('ONAY_BEKLIYOR', 'YONETICI_ONAYLADI', 'MUHASEBE_ONAYLADI') ORDER BY er.submittedAt ASC")
    List<ExpenseReport> findPendingApproval();

    @Query("SELECT er FROM ExpenseReport er WHERE er.status = 'ONAY_BEKLIYOR' AND er.departmentId = :departmentId ORDER BY er.submittedAt ASC")
    List<ExpenseReport> findPendingManagerApproval(@Param("departmentId") String departmentId);

    @Query("SELECT er FROM ExpenseReport er WHERE er.status = 'YONETICI_ONAYLADI' ORDER BY er.managerApprovedAt ASC")
    List<ExpenseReport> findPendingFinanceApproval();

    long countByStatusAndCompanyId(String status, String companyId);

    long countByStatus(String status);

    @Query("SELECT COALESCE(SUM(er.totalAmount), 0) FROM ExpenseReport er WHERE er.status IN ('MUHASEBE_ONAYLADI', 'ODENDI') AND er.companyId = :companyId")
    BigDecimal getTotalApprovedExpensesByCompanyId(@Param("companyId") String companyId);

    @Query("SELECT COALESCE(SUM(er.totalKdv), 0) FROM ExpenseReport er WHERE er.status IN ('MUHASEBE_ONAYLADI', 'ODENDI') AND er.companyId = :companyId")
    BigDecimal getTotalApprovedKdvByCompanyId(@Param("companyId") String companyId);

    @Query("SELECT COALESCE(SUM(er.totalAmount), 0) FROM ExpenseReport er WHERE er.status IN ('MUHASEBE_ONAYLADI', 'ODENDI') " +
           "AND er.companyId = :companyId AND er.periodStart >= :monthStart")
    BigDecimal getMonthlyExpenseAmountByCompanyId(@Param("companyId") String companyId, @Param("monthStart") LocalDate monthStart);

    @Query("SELECT COALESCE(SUM(er.totalAmount), 0) FROM ExpenseReport er WHERE er.status IN ('MUHASEBE_ONAYLADI', 'ODENDI')")
    BigDecimal getTotalApprovedExpenses();

    @Query("SELECT COALESCE(SUM(er.totalKdv), 0) FROM ExpenseReport er WHERE er.status IN ('MUHASEBE_ONAYLADI', 'ODENDI')")
    BigDecimal getTotalApprovedKdv();

    @Query("SELECT COALESCE(SUM(er.totalAmount), 0) FROM ExpenseReport er WHERE er.status IN ('MUHASEBE_ONAYLADI', 'ODENDI') " +
           "AND er.periodStart >= :monthStart")
    BigDecimal getMonthlyExpenseAmount(@Param("monthStart") LocalDate monthStart);

    @Query("SELECT COALESCE(SUM(er.totalAmount), 0) FROM ExpenseReport er WHERE er.employeeId = :employeeId " +
           "AND er.status NOT IN ('TASLAK', 'REDDEDILDI') AND er.periodStart >= :monthStart")
    BigDecimal getEmployeeMonthlySpent(@Param("employeeId") String employeeId, @Param("monthStart") LocalDate monthStart);

    @Query("SELECT COALESCE(SUM(er.totalAmount), 0) FROM ExpenseReport er WHERE er.departmentId = :departmentId " +
           "AND er.status NOT IN ('TASLAK', 'REDDEDILDI') AND er.periodStart >= :monthStart")
    BigDecimal getDepartmentMonthlySpent(@Param("departmentId") String departmentId, @Param("monthStart") LocalDate monthStart);

    @Query("SELECT COALESCE(SUM(er.totalAmount), 0) FROM ExpenseReport er WHERE er.projectId = :projectId " +
           "AND er.status NOT IN ('TASLAK', 'REDDEDILDI') AND er.periodStart >= :monthStart")
    BigDecimal getProjectMonthlySpent(@Param("projectId") String projectId, @Param("monthStart") LocalDate monthStart);

    @Query("SELECT COALESCE(SUM(er.totalAmount), 0) FROM ExpenseReport er WHERE er.employeeId = :employeeId " +
           "AND er.status NOT IN ('TASLAK', 'REDDEDILDI') AND EXTRACT(YEAR FROM er.periodStart) = :year")
    BigDecimal getEmployeeYearlySpent(@Param("employeeId") String employeeId, @Param("year") int year);

    @Query("SELECT COALESCE(SUM(er.totalAmount), 0) FROM ExpenseReport er WHERE er.departmentId = :departmentId " +
           "AND er.status NOT IN ('TASLAK', 'REDDEDILDI') AND EXTRACT(YEAR FROM er.periodStart) = :year")
    BigDecimal getDepartmentYearlySpent(@Param("departmentId") String departmentId, @Param("year") int year);

    @Query("SELECT COALESCE(SUM(er.totalAmount), 0) FROM ExpenseReport er WHERE er.projectId = :projectId " +
           "AND er.status NOT IN ('TASLAK', 'REDDEDILDI') AND EXTRACT(YEAR FROM er.periodStart) = :year")
    BigDecimal getProjectYearlySpent(@Param("projectId") String projectId, @Param("year") int year);
}
