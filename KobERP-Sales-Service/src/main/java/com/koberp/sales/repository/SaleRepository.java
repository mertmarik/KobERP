package com.koberp.sales.repository;

import com.koberp.sales.entity.Sale;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface SaleRepository extends JpaRepository<Sale, Long> {

    List<Sale> findByStockIdAndCompanyId(Long stockId, String companyId);
    Optional<Sale> findByIdAndCompanyId(Long id, String companyId);
    List<Sale> findByCompanyId(String companyId);

    @Query(value = "SELECT COALESCE(SUM(sale_price * CAST(sale_quantity AS INTEGER)), 0) FROM sales.sales WHERE company_id = :companyId", nativeQuery = true)
    BigDecimal getTotalRevenue(@Param("companyId") String companyId);

    @Query(value = "SELECT COALESCE(SUM(profit), 0) FROM sales.sales WHERE company_id = :companyId", nativeQuery = true)
    BigDecimal getTotalProfit(@Param("companyId") String companyId);

    @Query(value = "SELECT EXTRACT(MONTH FROM last_sale_date)::INTEGER AS month, " +
            "COALESCE(SUM(sale_price * CAST(sale_quantity AS INTEGER)), 0) AS revenue " +
            "FROM sales.sales WHERE last_sale_date >= :startDate AND company_id = :companyId " +
            "GROUP BY EXTRACT(MONTH FROM last_sale_date) ORDER BY month",
            nativeQuery = true)
    List<Object[]> getMonthlyRevenue(@Param("startDate") LocalDate startDate, @Param("companyId") String companyId);
}
