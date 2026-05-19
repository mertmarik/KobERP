package com.koberp.expense.controller;

import com.koberp.expense.dto.*;
import com.koberp.expense.service.BudgetService;
import com.koberp.expense.service.ExpenseReportService;
import com.koberp.expense.service.ProjectService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/expenses")
@RequiredArgsConstructor
@Tag(name = "Masraf Yönetimi", description = "AI destekli personel masraf ve harcama yönetimi")
@SecurityRequirement(name = "bearer-jwt")
public class ExpenseController {

    private final ExpenseReportService reportService;
    private final BudgetService budgetService;
    private final ProjectService projectService;
    private static final String DEFAULT_COMPANY = "default";

    // ==================== EXPENSE REPORTS ====================

    @PostMapping("/reports")
    @Operation(summary = "Yeni masraf formu oluştur (Taslak)")
    public ResponseEntity<ExpenseReportResponse> createReport(
            @Valid @RequestBody ExpenseReportRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(reportService.createExpenseReport(request, companyId));
    }

    @GetMapping("/reports")
    @Operation(summary = "Masraf formlarını listele (filtreli)")
    public ResponseEntity<List<ExpenseReportResponse>> getReports(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String departmentId,
            @RequestParam(required = false) String employeeId,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(reportService.getAllExpenseReports(search, status, departmentId, employeeId, companyId));
    }

    @GetMapping("/reports/{id}")
    @Operation(summary = "Masraf formu detayı")
    public ResponseEntity<ExpenseReportResponse> getReport(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(reportService.getExpenseReportById(id, companyId));
    }

    @PutMapping("/reports/{id}")
    @Operation(summary = "Taslak masraf formunu güncelle")
    public ResponseEntity<ExpenseReportResponse> updateReport(
            @PathVariable Long id,
            @Valid @RequestBody ExpenseReportRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(reportService.updateExpenseReport(id, request, companyId));
    }

    @DeleteMapping("/reports/{id}")
    @Operation(summary = "Taslak masraf formunu sil")
    public ResponseEntity<Void> deleteReport(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        reportService.deleteExpenseReport(id);
        return ResponseEntity.noContent().build();
    }

    // ==================== APPROVAL WORKFLOW ====================

    @PutMapping("/reports/{id}/submit")
    @Operation(summary = "Masraf formunu onaya gönder (TASLAK → ONAY_BEKLIYOR)")
    public ResponseEntity<ExpenseReportResponse> submitForApproval(@PathVariable Long id) {
        return ResponseEntity.ok(reportService.submitForApproval(id));
    }

    @PutMapping("/reports/{id}/manager-approve")
    @Operation(summary = "Yönetici onayı (ONAY_BEKLIYOR → YONETICI_ONAYLADI)")
    public ResponseEntity<ExpenseReportResponse> managerApprove(
            @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt) {
        String approvedBy = jwt.getClaimAsString("email");
        return ResponseEntity.ok(reportService.managerApprove(id, approvedBy));
    }

    @PutMapping("/reports/{id}/finance-approve")
    @Operation(summary = "Muhasebe onayı (YONETICI_ONAYLADI → MUHASEBE_ONAYLADI)")
    public ResponseEntity<ExpenseReportResponse> financeApprove(
            @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt) {
        String approvedBy = jwt.getClaimAsString("email");
        return ResponseEntity.ok(reportService.financeApprove(id, approvedBy));
    }

    @PutMapping("/reports/{id}/reject")
    @Operation(summary = "Masraf formunu reddet")
    public ResponseEntity<ExpenseReportResponse> reject(
            @PathVariable Long id,
            @RequestBody StatusUpdateRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        String rejectedBy = jwt.getClaimAsString("email");
        return ResponseEntity.ok(reportService.reject(id, rejectedBy, request.getReason()));
    }

    @PutMapping("/reports/{id}/mark-paid")
    @Operation(summary = "Ödendi olarak işaretle (MUHASEBE_ONAYLADI → ODENDI)")
    public ResponseEntity<ExpenseReportResponse> markAsPaid(@PathVariable Long id) {
        return ResponseEntity.ok(reportService.markAsPaid(id));
    }

    @GetMapping("/reports/pending-approval")
    @Operation(summary = "Onay bekleyen masraf formları")
    public ResponseEntity<List<ExpenseReportResponse>> getPendingApproval(
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(reportService.getPendingApproval(companyId));
    }

    @GetMapping("/reports/{id}/anomalies")
    @Operation(summary = "Masraf formu anomali kontrolleri")
    public ResponseEntity<List<AnomalyFlag>> getAnomalies(@PathVariable Long id) {
        return ResponseEntity.ok(reportService.getAnomalies(id));
    }

    // ==================== EXPENSE ITEMS ====================

    @PostMapping("/reports/{reportId}/items")
    @Operation(summary = "Masraf formuna kalem ekle")
    public ResponseEntity<ExpenseItemResponse> addItem(
            @PathVariable Long reportId,
            @Valid @RequestBody ExpenseItemRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(reportService.addItem(reportId, request));
    }

    @PutMapping("/items/{itemId}")
    @Operation(summary = "Masraf kalemini güncelle")
    public ResponseEntity<ExpenseItemResponse> updateItem(
            @PathVariable Long itemId,
            @Valid @RequestBody ExpenseItemRequest request) {
        return ResponseEntity.ok(reportService.updateItem(itemId, request));
    }

    @DeleteMapping("/items/{itemId}")
    @Operation(summary = "Masraf kalemini sil")
    public ResponseEntity<Void> deleteItem(@PathVariable Long itemId) {
        reportService.deleteItem(itemId);
        return ResponseEntity.noContent().build();
    }

    // ==================== BUDGET LIMITS ====================

    @GetMapping("/budgets")
    @Operation(summary = "Bütçe limitlerini listele")
    public ResponseEntity<List<BudgetLimitResponse>> getBudgets(
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(budgetService.getAllBudgetLimits(companyId));
    }

    @PostMapping("/budgets")
    @Operation(summary = "Yeni bütçe limiti oluştur")
    public ResponseEntity<BudgetLimitResponse> createBudget(
            @Valid @RequestBody BudgetLimitRequest request,
            @AuthenticationPrincipal Jwt jwt,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        String createdBy = jwt.getClaimAsString("email");
        return ResponseEntity.status(HttpStatus.CREATED).body(budgetService.createBudgetLimit(request, createdBy, companyId));
    }

    @PutMapping("/budgets/{id}")
    @Operation(summary = "Bütçe limitini güncelle")
    public ResponseEntity<BudgetLimitResponse> updateBudget(
            @PathVariable Long id,
            @Valid @RequestBody BudgetLimitRequest request,
            @AuthenticationPrincipal Jwt jwt,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        String updatedBy = jwt.getClaimAsString("email");
        return ResponseEntity.ok(budgetService.updateBudgetLimit(id, request, updatedBy, companyId));
    }

    @DeleteMapping("/budgets/{id}")
    @Operation(summary = "Bütçe limitini sil")
    public ResponseEntity<Void> deleteBudget(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        budgetService.deleteBudgetLimit(id, companyId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/budgets/{id}")
    @Operation(summary = "Bütçe limit detayı")
    public ResponseEntity<BudgetLimitResponse> getBudget(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(budgetService.getBudgetLimitById(id, companyId));
    }

    // ==================== DASHBOARD & REPORTS ====================

    @GetMapping("/dashboard")
    @Operation(summary = "Masraf yönetimi dashboard verileri")
    public ResponseEntity<ExpenseDashboardResponse> getDashboard(
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(reportService.getDashboard(companyId));
    }

    @GetMapping("/reports/kdv-summary")
    @Operation(summary = "KDV özet raporu (beyanname desteği)")
    public ResponseEntity<KdvSummaryResponse> getKdvSummary() {
        return ResponseEntity.ok(reportService.getKdvSummary());
    }

    // ==================== PROJECTS ====================

    @GetMapping("/projects")
    @Operation(summary = "Aktif projeleri listele")
    public ResponseEntity<List<ProjectResponse>> getProjects(
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(projectService.getActiveProjects(companyId));
    }

    @PostMapping("/projects")
    @Operation(summary = "Yeni proje oluştur")
    public ResponseEntity<ProjectResponse> createProject(
            @Valid @RequestBody ProjectRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(projectService.createProject(request, companyId));
    }

    @PutMapping("/projects/{id}")
    @Operation(summary = "Proje güncelle")
    public ResponseEntity<ProjectResponse> updateProject(
            @PathVariable Long id,
            @Valid @RequestBody ProjectRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(projectService.updateProject(id, request, companyId));
    }

    @DeleteMapping("/projects/{id}")
    @Operation(summary = "Projeyi pasife al")
    public ResponseEntity<Void> deleteProject(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        projectService.deleteProject(id, companyId);
        return ResponseEntity.noContent().build();
    }
}
