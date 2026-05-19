package com.koberp.finance.controller;

import com.koberp.finance.dto.*;
import com.koberp.finance.service.DashboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/dashboard")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Dashboard", description = "Dashboard analytics APIs - Financial overview")
@SecurityRequirement(name = "bearer-jwt")
public class DashboardController {

    private final DashboardService dashboardService;
    private static final String DEFAULT_COMPANY = "default";

    @GetMapping("/summary")
    @Operation(summary = "Get dashboard summary", 
               description = "Retrieves total revenue, total expenses, and net profit")
    public ResponseEntity<DashboardSummaryDTO> getDashboardSummary(
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        log.info("REST request to get dashboard summary for company: {}", companyId);
        DashboardSummaryDTO response = dashboardService.getDashboardSummary();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/income-expense-chart")
    @Operation(summary = "Get income vs expenses chart data", 
               description = "Retrieves monthly income and expenses for the last 6 months")
    public ResponseEntity<IncomeExpenseChartDTO> getIncomeExpenseChart(
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        log.info("REST request to get income vs expense chart");
        IncomeExpenseChartDTO response = dashboardService.getIncomeExpenseChart();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/expense-categories")
    @Operation(summary = "Get expense categories distribution", 
               description = "Retrieves expense breakdown by category with percentages")
    public ResponseEntity<ExpenseCategoryDTO> getExpenseCategories(
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        log.info("REST request to get expense categories");
        ExpenseCategoryDTO response = dashboardService.getExpenseCategories();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/performance")
    @Operation(summary = "Get performance metrics", 
               description = "Retrieves profit/loss status and growth rate")
    public ResponseEntity<PerformanceDTO> getPerformance(
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        log.info("REST request to get performance metrics");
        PerformanceDTO response = dashboardService.getPerformance();
        return ResponseEntity.ok(response);
    }
}
