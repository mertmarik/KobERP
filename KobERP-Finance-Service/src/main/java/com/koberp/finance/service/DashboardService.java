package com.koberp.finance.service;

import com.koberp.finance.dto.*;
import com.koberp.finance.repository.DocumentAnalysesRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class DashboardService {

    private final DocumentAnalysesRepository documentAnalysesRepository;

    @PersistenceContext
    private EntityManager entityManager;

    public DashboardSummaryDTO getDashboardSummary() {
        log.info("Fetching dashboard summary");

        BigDecimal totalRevenue = getTotalSalesRevenue();
        BigDecimal totalExpenses = documentAnalysesRepository.getTotalExpenses();
        BigDecimal netProfit = totalRevenue.subtract(totalExpenses);

        log.info("Dashboard summary - Revenue: {}, Expenses: {}, Net Profit: {}", 
                totalRevenue, totalExpenses, netProfit);

        return new DashboardSummaryDTO(totalRevenue, totalExpenses, netProfit);
    }

    public IncomeExpenseChartDTO getIncomeExpenseChart() {
        log.info("Fetching income vs expense chart data for last 6 months");
        
        LocalDate startDate = LocalDate.now().minusMonths(6);
        LocalDateTime startDateTime = startDate.atStartOfDay();

        List<Object[]> monthlyRevenue = getMonthlyRevenueDirect(startDate);
        List<Object[]> monthlyExpenses = documentAnalysesRepository.getMonthlyExpenses(startDateTime);

        Map<Integer, BigDecimal> revenueMap = monthlyRevenue.stream()
                .collect(Collectors.toMap(
                        row -> ((Number) row[0]).intValue(),
                        row -> {
                            if (row[1] instanceof BigDecimal) {
                                return (BigDecimal) row[1];
                            } else if (row[1] instanceof Number) {
                                return BigDecimal.valueOf(((Number) row[1]).doubleValue());
                            }
                            return BigDecimal.ZERO;
                        }
                ));

        Map<Integer, BigDecimal> expensesMap = monthlyExpenses.stream()
                .collect(Collectors.toMap(
                        row -> ((Number) row[0]).intValue(),
                        row -> {
                            if (row[1] instanceof BigDecimal) {
                                return (BigDecimal) row[1];
                            } else if (row[1] instanceof Number) {
                                return BigDecimal.valueOf(((Number) row[1]).doubleValue());
                            }
                            return BigDecimal.ZERO;
                        }
                ));

        List<IncomeExpenseChartDTO.MonthlyDataDTO> chartData = new ArrayList<>();
        
        for (int i = 5; i >= 0; i--) {
            LocalDate date = LocalDate.now().minusMonths(i);
            int monthValue = date.getMonthValue();
            String monthName = date.getMonth().toString().substring(0, 3);

            BigDecimal income = revenueMap.getOrDefault(monthValue, BigDecimal.ZERO);
            BigDecimal expenses = expensesMap.getOrDefault(monthValue, BigDecimal.ZERO);

            chartData.add(new IncomeExpenseChartDTO.MonthlyDataDTO(monthName, income, expenses));
        }

        return new IncomeExpenseChartDTO(chartData);
    }

    public ExpenseCategoryDTO getExpenseCategories() {
        log.info("Fetching expense categories distribution");
        
        List<Object[]> categoriesData = documentAnalysesRepository.getExpensesByCategory();
        BigDecimal totalExpenses = documentAnalysesRepository.getTotalExpenses();

        List<ExpenseCategoryDTO.CategoryDataDTO> categories = categoriesData.stream()
                .map(row -> {
                    String categoryName = (String) row[0];
                    BigDecimal amount = (BigDecimal) row[1];
                    Long count = ((Number) row[2]).longValue();
                    
                    BigDecimal percentage = BigDecimal.ZERO;
                    if (totalExpenses.compareTo(BigDecimal.ZERO) > 0) {
                        percentage = amount.divide(totalExpenses, 4, RoundingMode.HALF_UP)
                                .multiply(BigDecimal.valueOf(100))
                                .setScale(2, RoundingMode.HALF_UP);
                    }

                    return new ExpenseCategoryDTO.CategoryDataDTO(
                            categoryName,
                            amount,
                            percentage,
                            count
                    );
                })
                .collect(Collectors.toList());

        BigDecimal totalPercentage = categories.stream()
                .map(ExpenseCategoryDTO.CategoryDataDTO::getPercentage)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new ExpenseCategoryDTO(categories, totalPercentage);
    }

    public PerformanceDTO getPerformance() {
        log.info("Calculating performance metrics");
        
        DashboardSummaryDTO summary = getDashboardSummary();
        
        // Calculate growth rate (simplified example)
        BigDecimal growthRate = BigDecimal.ZERO;
        if (summary.getTotalRevenue().compareTo(BigDecimal.ZERO) > 0) {
            growthRate = summary.getNetProfit()
                    .divide(summary.getTotalRevenue(), 4, RoundingMode.HALF_UP)
                    .multiply(BigDecimal.valueOf(100))
                    .setScale(2, RoundingMode.HALF_UP);
        }

        String profitStatus = summary.getNetProfit().compareTo(BigDecimal.ZERO) >= 0 ? "Positive" : "Negative";
        String growthStatus = growthRate.compareTo(BigDecimal.ZERO) >= 0 ? "Positive Growth" : "Negative Growth";

        return new PerformanceDTO(growthRate, profitStatus, growthStatus);
    }

    private BigDecimal getTotalSalesRevenue() {
        try {
            Object result = entityManager.createNativeQuery(
                    "SELECT COALESCE(SUM(sale_price), 0) FROM sales.sales")
                    .getSingleResult();
            return result != null ? new BigDecimal(result.toString()) : BigDecimal.ZERO;
        } catch (Exception e) {
            log.error("Sales revenue direct query error: {}", e.getMessage());
            return BigDecimal.ZERO;
        }
    }

    @SuppressWarnings("unchecked")
    private List<Object[]> getMonthlyRevenueDirect(LocalDate startDate) {
        try {
            List<Object[]> rows = entityManager.createNativeQuery(
                    "SELECT EXTRACT(MONTH FROM last_sale_date) as month, COALESCE(SUM(sale_price), 0) as revenue " +
                    "FROM sales.sales WHERE last_sale_date >= :startDate " +
                    "GROUP BY EXTRACT(MONTH FROM last_sale_date)")
                    .setParameter("startDate", startDate)
                    .getResultList();
            return rows;
        } catch (Exception e) {
            log.error("Monthly sales revenue query error: {}", e.getMessage());
            return Collections.emptyList();
        }
    }
}
