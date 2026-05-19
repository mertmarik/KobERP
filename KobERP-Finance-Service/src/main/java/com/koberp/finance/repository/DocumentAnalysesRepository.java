package com.koberp.finance.repository;

import com.koberp.finance.entity.DocumentAnalyses;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface DocumentAnalysesRepository extends JpaRepository<DocumentAnalyses, Long> {

    // Get total expenses
    @Query(value = "SELECT COALESCE(SUM(ucret), 0) FROM finance.document_analyses", nativeQuery = true)
    BigDecimal getTotalExpenses();

    // Get expenses by date range
    List<DocumentAnalyses> findByTarihBetween(LocalDateTime startDate, LocalDateTime endDate);

    // Get expenses by category
    List<DocumentAnalyses> findByCategory(String category);

    // Get monthly expenses for last 6 months
    @Query(value = "SELECT EXTRACT(MONTH FROM tarih) as month, COALESCE(SUM(ucret), 0) as expenses " +
           "FROM finance.document_analyses WHERE tarih >= :startDate " +
           "GROUP BY EXTRACT(MONTH FROM tarih)", nativeQuery = true)
    List<Object[]> getMonthlyExpenses(@Param("startDate") LocalDateTime startDate);

    // Get expense distribution by category
    @Query(value = "SELECT category, COALESCE(SUM(ucret), 0) as total, COUNT(*) as count " +
           "FROM finance.document_analyses WHERE category IS NOT NULL " +
           "GROUP BY category", nativeQuery = true)
    List<Object[]> getExpensesByCategory();

    // Get expenses by user
    List<DocumentAnalyses> findByUserId(String userId);

    // Get total expenses for company
    @Query(value = "SELECT COALESCE(SUM(ucret), 0) FROM finance.document_analyses WHERE company_id = :companyId", nativeQuery = true)
    BigDecimal getTotalExpensesByCompanyId(@Param("companyId") String companyId);

    // Get expenses by date range for company
    List<DocumentAnalyses> findByTarihBetweenAndCompanyId(LocalDateTime startDate, LocalDateTime endDate, String companyId);

    // Get expenses by category for company
    List<DocumentAnalyses> findByCategoryAndCompanyId(String category, String companyId);

    // Get expenses by user for company
    List<DocumentAnalyses> findByUserIdAndCompanyId(String userId, String companyId);

    // Get documents by status for company
    List<DocumentAnalyses> findByStatusAndCompanyId(String status, String companyId);

    List<DocumentAnalyses> findByCompanyId(String companyId);

    Optional<DocumentAnalyses> findByIdAndCompanyId(Long id, String companyId);
}
