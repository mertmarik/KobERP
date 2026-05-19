package com.koberp.expense.service;

import com.koberp.expense.dto.*;
import com.koberp.expense.entity.ExpenseItem;
import com.koberp.expense.entity.ExpenseReport;
import com.koberp.expense.exception.InvalidStatusTransitionException;
import com.koberp.expense.exception.ResourceNotFoundException;
import com.koberp.expense.repository.ExpenseItemRepository;
import com.koberp.expense.repository.ExpenseReportRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ExpenseReportService {

    private final ExpenseReportRepository reportRepository;
    private final ExpenseItemRepository itemRepository;
    private final AnomalyDetectionService anomalyDetectionService;
    private final BudgetService budgetService;
    private final FinanceIntegrationService financeIntegrationService;

    private static final Set<String> VALID_STATUSES = Set.of(
            "TASLAK", "ONAY_BEKLIYOR", "YONETICI_ONAYLADI", "MUHASEBE_ONAYLADI", "REDDEDILDI", "ODENDI");

    @Transactional
    public ExpenseReportResponse createExpenseReport(ExpenseReportRequest request, String companyId) {
        ExpenseReport report = new ExpenseReport();
        report.setCompanyId(companyId);
        report.setEmployeeId(request.getEmployeeId());
        report.setEmployeeName(request.getEmployeeName());
        report.setDepartmentId(request.getDepartmentId());
        report.setTitle(request.getTitle());
        report.setDescription(request.getDescription());
        report.setCurrency(request.getCurrency() != null ? request.getCurrency() : "TL");
        report.setPeriodStart(request.getPeriodStart());
        report.setPeriodEnd(request.getPeriodEnd());
        report.setProjectId(request.getProjectId());
        report.setProjectName(request.getProjectName());
        report.setStatus("TASLAK");

        if (request.getItems() != null) {
            for (ExpenseItemRequest itemReq : request.getItems()) {
                ExpenseItem item = mapItemRequest(itemReq);
                item.setExpenseReport(report);
                report.getItems().add(item);
            }
        }

        report.recalculateTotals();
        ExpenseReport saved = reportRepository.save(report);
        return mapToResponse(saved);
    }

    public List<ExpenseReportResponse> getAllExpenseReports(String search, String status, String departmentId, String employeeId, String companyId) {
        List<ExpenseReport> reports = reportRepository.findByFilters(companyId, search, status, departmentId, employeeId);
        return reports.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    public ExpenseReportResponse getExpenseReportById(Long id, String companyId) {
        ExpenseReport report = reportRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Masraf formu bulunamadı: " + id));
        return mapToResponse(report);
    }

    @Transactional
    public ExpenseReportResponse updateExpenseReport(Long id, ExpenseReportRequest request, String companyId) {
        ExpenseReport report = reportRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Masraf formu bulunamadı: " + id));

        if (!"TASLAK".equals(report.getStatus())) {
            throw new InvalidStatusTransitionException("Sadece taslak durumundaki masraf formları düzenlenebilir");
        }

        report.setTitle(request.getTitle());
        report.setDescription(request.getDescription());
        report.setEmployeeName(request.getEmployeeName());
        report.setDepartmentId(request.getDepartmentId());
        report.setCurrency(request.getCurrency());
        report.setPeriodStart(request.getPeriodStart());
        report.setPeriodEnd(request.getPeriodEnd());
        report.setProjectId(request.getProjectId());
        report.setProjectName(request.getProjectName());

        report.getItems().clear();
        if (request.getItems() != null) {
            for (ExpenseItemRequest itemReq : request.getItems()) {
                ExpenseItem item = mapItemRequest(itemReq);
                item.setExpenseReport(report);
                report.getItems().add(item);
            }
        }

        report.recalculateTotals();
        ExpenseReport updated = reportRepository.save(report);
        return mapToResponse(updated);
    }

    @Transactional
    public ExpenseReportResponse submitForApproval(Long id) {
        ExpenseReport report = reportRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Masraf formu bulunamadı: " + id));

        validateStatusTransition(report.getStatus(), "ONAY_BEKLIYOR");

        // Fatura/masraf kalemi olmadan onaya gönderilemez
        if (report.getItems() == null || report.getItems().isEmpty()) {
            throw new IllegalStateException("Masraf formuna en az bir fatura/masraf kalemi eklenmeden onaya gönderilemez.");
        }

        // Check budget limits before submission
        budgetService.validateBudgetOnSubmission(report);

        // Run anomaly detection
        List<AnomalyFlag> anomalies = anomalyDetectionService.checkForAnomalies(report);
        if (!anomalies.isEmpty()) {
            StringBuilder flags = new StringBuilder();
            for (AnomalyFlag flag : anomalies) {
                flags.append("[").append(flag.getSeverity()).append("] ")
                     .append(flag.getDescription()).append("; ");
            }
            report.setAnomalyFlags(flags.toString());
        }

        report.setStatus("ONAY_BEKLIYOR");
        report.setSubmittedAt(LocalDateTime.now());
        ExpenseReport updated = reportRepository.save(report);
        return mapToResponse(updated);
    }

    @Transactional
    public ExpenseReportResponse managerApprove(Long id, String approvedBy) {
        ExpenseReport report = reportRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Masraf formu bulunamadı: " + id));

        validateStatusTransition(report.getStatus(), "YONETICI_ONAYLADI");
        report.setStatus("YONETICI_ONAYLADI");
        report.setManagerApprovedAt(LocalDateTime.now());
        report.setManagerApprovedBy(approvedBy);

        ExpenseReport updated = reportRepository.save(report);
        return mapToResponse(updated);
    }

    @Transactional
    public ExpenseReportResponse financeApprove(Long id, String approvedBy) {
        ExpenseReport report = reportRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Masraf formu bulunamadı: " + id));

        validateStatusTransition(report.getStatus(), "MUHASEBE_ONAYLADI");
        report.setStatus("MUHASEBE_ONAYLADI");
        report.setFinanceApprovedAt(LocalDateTime.now());
        report.setFinanceApprovedBy(approvedBy);

        ExpenseReport updated = reportRepository.save(report);

        // Finans servisine bildirim gönder
        financeIntegrationService.notifyFinanceOnApproval(updated);

        return mapToResponse(updated);
    }

    @Transactional
    public ExpenseReportResponse reject(Long id, String rejectedBy, String reason) {
        ExpenseReport report = reportRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Masraf formu bulunamadı: " + id));

        if (!"ONAY_BEKLIYOR".equals(report.getStatus()) && !"YONETICI_ONAYLADI".equals(report.getStatus())) {
            throw new InvalidStatusTransitionException("Sadece onay bekleyen masraf formları reddedilebilir");
        }

        report.setStatus("REDDEDILDI");
        report.setRejectionReason(reason);

        ExpenseReport updated = reportRepository.save(report);
        return mapToResponse(updated);
    }

    @Transactional
    public ExpenseReportResponse markAsPaid(Long id) {
        ExpenseReport report = reportRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Masraf formu bulunamadı: " + id));

        validateStatusTransition(report.getStatus(), "ODENDI");
        report.setStatus("ODENDI");

        ExpenseReport updated = reportRepository.save(report);

        // Finans servisine ödeme bildirimi gönder
        financeIntegrationService.notifyFinanceOnPayment(updated);

        return mapToResponse(updated);
    }

    @Transactional
    public void deleteExpenseReport(Long id) {
        ExpenseReport report = reportRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Masraf formu bulunamadı: " + id));
        if (!"TASLAK".equals(report.getStatus())) {
            throw new InvalidStatusTransitionException("Sadece taslak durumundaki masraf formları silinebilir");
        }
        reportRepository.delete(report);
    }

    public List<ExpenseReportResponse> getPendingApproval(String companyId) {
        return reportRepository.findPendingApprovalByCompanyId(companyId).stream()
                .map(this::mapToResponse).collect(Collectors.toList());
    }

    public List<AnomalyFlag> getAnomalies(Long id) {
        ExpenseReport report = reportRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Masraf formu bulunamadı: " + id));
        return anomalyDetectionService.checkForAnomalies(report);
    }

    public ExpenseDashboardResponse getDashboard(String companyId) {
        ExpenseDashboardResponse dashboard = new ExpenseDashboardResponse();
        dashboard.setTotalReports(reportRepository.countByStatusAndCompanyId("TASLAK", companyId)
                + reportRepository.countByStatusAndCompanyId("ONAY_BEKLIYOR", companyId)
                + reportRepository.countByStatusAndCompanyId("YONETICI_ONAYLADI", companyId)
                + reportRepository.countByStatusAndCompanyId("MUHASEBE_ONAYLADI", companyId)
                + reportRepository.countByStatusAndCompanyId("REDDEDILDI", companyId)
                + reportRepository.countByStatusAndCompanyId("ODENDI", companyId));
        dashboard.setPendingApproval(
                reportRepository.countByStatusAndCompanyId("ONAY_BEKLIYOR", companyId) +
                reportRepository.countByStatusAndCompanyId("YONETICI_ONAYLADI", companyId));
        dashboard.setApprovedReports(reportRepository.countByStatusAndCompanyId("MUHASEBE_ONAYLADI", companyId));
        dashboard.setRejectedReports(reportRepository.countByStatusAndCompanyId("REDDEDILDI", companyId));
        dashboard.setPaidReports(reportRepository.countByStatusAndCompanyId("ODENDI", companyId));
        dashboard.setTotalExpenseAmount(reportRepository.getTotalApprovedExpensesByCompanyId(companyId));
        dashboard.setTotalKdvAmount(reportRepository.getTotalApprovedKdvByCompanyId(companyId));
        dashboard.setMonthlyExpenseAmount(reportRepository.getMonthlyExpenseAmountByCompanyId(
                companyId, LocalDate.now().withDayOfMonth(1)));
        return dashboard;
    }

    public KdvSummaryResponse getKdvSummary() {
        KdvSummaryResponse response = new KdvSummaryResponse();
        List<Object[]> rows = itemRepository.getKdvSummary();
        List<KdvSummaryResponse.KdvRateGroup> groups = new ArrayList<>();
        BigDecimal totalKdv = BigDecimal.ZERO;

        for (Object[] row : rows) {
            KdvSummaryResponse.KdvRateGroup group = new KdvSummaryResponse.KdvRateGroup();
            group.setKdvRate((BigDecimal) row[0]);
            group.setTotalKdvAmount((BigDecimal) row[1]);
            group.setItemCount((Long) row[2]);
            groups.add(group);
            totalKdv = totalKdv.add(group.getTotalKdvAmount());
        }

        response.setGroups(groups);
        response.setTotalKdv(totalKdv);
        return response;
    }

    // --- Item operations ---

    @Transactional
    public ExpenseItemResponse addItem(Long reportId, ExpenseItemRequest request) {
        ExpenseReport report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Masraf formu bulunamadı: " + reportId));
        if (!"TASLAK".equals(report.getStatus())) {
            throw new InvalidStatusTransitionException("Sadece taslak durumundaki formlara kalem eklenebilir");
        }

        ExpenseItem item = mapItemRequest(request);
        item.setExpenseReport(report);
        report.getItems().add(item);
        report.recalculateTotals();
        reportRepository.save(report);
        return mapItemResponse(item);
    }

    @Transactional
    public ExpenseItemResponse updateItem(Long itemId, ExpenseItemRequest request) {
        ExpenseItem item = itemRepository.findById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Masraf kalemi bulunamadı: " + itemId));
        if (!"TASLAK".equals(item.getExpenseReport().getStatus())) {
            throw new InvalidStatusTransitionException("Sadece taslak durumundaki formların kalemleri düzenlenebilir");
        }

        item.setReceiptAnalysisId(request.getReceiptAnalysisId());
        item.setDate(request.getDate());
        item.setCategory(request.getCategory());
        item.setDescription(request.getDescription());
        item.setAmount(request.getAmount());
        item.setKdvAmount(request.getKdvAmount());
        item.setKdvRate(request.getKdvRate());
        item.setVendorName(request.getVendorName());
        item.setVendorTaxNo(request.getVendorTaxNo());
        item.setReceiptNo(request.getReceiptNo());
        item.setAccountingCode(request.getAccountingCode());
        item.setReceiptImageUrl(request.getReceiptImageUrl());
        item.setAiConfidenceScore(request.getAiConfidenceScore());
        item.setManuallyEdited(request.getManuallyEdited() != null ? request.getManuallyEdited() : true);

        itemRepository.save(item);
        item.getExpenseReport().recalculateTotals();
        reportRepository.save(item.getExpenseReport());
        return mapItemResponse(item);
    }

    @Transactional
    public void deleteItem(Long itemId) {
        ExpenseItem item = itemRepository.findById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Masraf kalemi bulunamadı: " + itemId));
        if (!"TASLAK".equals(item.getExpenseReport().getStatus())) {
            throw new InvalidStatusTransitionException("Sadece taslak durumundaki formların kalemleri silinebilir");
        }
        ExpenseReport report = item.getExpenseReport();
        report.getItems().remove(item);
        report.recalculateTotals();
        reportRepository.save(report);
    }

    // --- Status validation ---

    private void validateStatusTransition(String currentStatus, String newStatus) {
        boolean valid = switch (currentStatus) {
            case "TASLAK" -> "ONAY_BEKLIYOR".equals(newStatus);
            case "ONAY_BEKLIYOR" -> "YONETICI_ONAYLADI".equals(newStatus) || "REDDEDILDI".equals(newStatus);
            case "YONETICI_ONAYLADI" -> "MUHASEBE_ONAYLADI".equals(newStatus) || "REDDEDILDI".equals(newStatus);
            case "MUHASEBE_ONAYLADI" -> "ODENDI".equals(newStatus);
            default -> false;
        };

        if (!valid) {
            throw new InvalidStatusTransitionException(
                    String.format("'%s' durumundan '%s' durumuna geçiş yapılamaz", currentStatus, newStatus));
        }
    }

    // --- Mappers ---

    private ExpenseItem mapItemRequest(ExpenseItemRequest req) {
        ExpenseItem item = new ExpenseItem();
        item.setReceiptAnalysisId(req.getReceiptAnalysisId());
        item.setDate(req.getDate());
        item.setCategory(req.getCategory());
        item.setDescription(req.getDescription());
        item.setAmount(req.getAmount());
        item.setKdvAmount(req.getKdvAmount() != null ? req.getKdvAmount() : BigDecimal.ZERO);
        item.setKdvRate(req.getKdvRate());
        item.setVendorName(req.getVendorName());
        item.setVendorTaxNo(req.getVendorTaxNo());
        item.setReceiptNo(req.getReceiptNo());
        item.setAccountingCode(req.getAccountingCode());
        item.setReceiptImageUrl(req.getReceiptImageUrl());
        item.setAiConfidenceScore(req.getAiConfidenceScore());
        item.setManuallyEdited(req.getManuallyEdited() != null ? req.getManuallyEdited() : false);
        return item;
    }

    private ExpenseReportResponse mapToResponse(ExpenseReport report) {
        ExpenseReportResponse r = new ExpenseReportResponse();
        r.setId(report.getId());
        r.setReportNo(report.getReportNo());
        r.setEmployeeId(report.getEmployeeId());
        r.setEmployeeName(report.getEmployeeName());
        r.setDepartmentId(report.getDepartmentId());
        r.setTitle(report.getTitle());
        r.setDescription(report.getDescription());
        r.setTotalAmount(report.getTotalAmount());
        r.setTotalKdv(report.getTotalKdv());
        r.setCurrency(report.getCurrency());
        r.setPeriodStart(report.getPeriodStart());
        r.setPeriodEnd(report.getPeriodEnd());
        r.setProjectId(report.getProjectId());
        r.setProjectName(report.getProjectName());
        r.setStatus(report.getStatus());
        r.setSubmittedAt(report.getSubmittedAt());
        r.setManagerApprovedAt(report.getManagerApprovedAt());
        r.setManagerApprovedBy(report.getManagerApprovedBy());
        r.setFinanceApprovedAt(report.getFinanceApprovedAt());
        r.setFinanceApprovedBy(report.getFinanceApprovedBy());
        r.setRejectionReason(report.getRejectionReason());
        r.setAnomalyFlags(report.getAnomalyFlags());
        r.setCreatedAt(report.getCreatedAt());
        r.setUpdatedAt(report.getUpdatedAt());

        if (report.getItems() != null) {
            r.setItems(report.getItems().stream()
                    .map(this::mapItemResponse)
                    .collect(Collectors.toList()));
        }
        return r;
    }

    private ExpenseItemResponse mapItemResponse(ExpenseItem item) {
        ExpenseItemResponse r = new ExpenseItemResponse();
        r.setId(item.getId());
        r.setReceiptAnalysisId(item.getReceiptAnalysisId());
        r.setDate(item.getDate());
        r.setCategory(item.getCategory());
        r.setDescription(item.getDescription());
        r.setAmount(item.getAmount());
        r.setKdvAmount(item.getKdvAmount());
        r.setKdvRate(item.getKdvRate());
        r.setVendorName(item.getVendorName());
        r.setVendorTaxNo(item.getVendorTaxNo());
        r.setReceiptNo(item.getReceiptNo());
        r.setAccountingCode(item.getAccountingCode());
        r.setReceiptImageUrl(item.getReceiptImageUrl());
        r.setAiConfidenceScore(item.getAiConfidenceScore());
        r.setManuallyEdited(item.getManuallyEdited());
        r.setCreatedAt(item.getCreatedAt());
        return r;
    }
}
