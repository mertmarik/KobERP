package com.koberp.expense.repository;

import com.koberp.expense.entity.ExpenseItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

@Repository
public interface ExpenseItemRepository extends JpaRepository<ExpenseItem, Long> {

    List<ExpenseItem> findByExpenseReportIdOrderByDateDesc(Long expenseReportId);

    @Query("SELECT ei.category, COALESCE(SUM(ei.amount), 0) FROM ExpenseItem ei " +
           "JOIN ei.expenseReport er WHERE er.status IN ('MUHASEBE_ONAYLADI', 'ODENDI') " +
           "GROUP BY ei.category")
    List<Object[]> sumByCategory();

    @Query("SELECT AVG(ei.amount) FROM ExpenseItem ei WHERE ei.category = :category")
    BigDecimal getAverageAmountByCategory(@Param("category") String category);

    @Query("SELECT ei FROM ExpenseItem ei WHERE ei.vendorName = :vendorName AND ei.date = :date AND ei.amount = :amount " +
           "AND ei.expenseReport.employeeId = :employeeId")
    List<ExpenseItem> findDuplicates(
            @Param("vendorName") String vendorName,
            @Param("date") java.time.LocalDate date,
            @Param("amount") BigDecimal amount,
            @Param("employeeId") String employeeId);

    @Query("SELECT ei.kdvRate, COALESCE(SUM(ei.kdvAmount), 0), COUNT(ei) FROM ExpenseItem ei " +
           "JOIN ei.expenseReport er WHERE er.status IN ('MUHASEBE_ONAYLADI', 'ODENDI') " +
           "AND ei.kdvRate IS NOT NULL GROUP BY ei.kdvRate ORDER BY ei.kdvRate")
    List<Object[]> getKdvSummary();
}
