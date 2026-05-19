package com.koberp.projectservice.controller;

import com.koberp.projectservice.dto.*;
import com.koberp.projectservice.service.ActivityReportService;
import com.koberp.projectservice.service.TimesheetService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/timesheets")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Tag(name = "Zaman Çizelgesi", description = "Timesheet giriş, onay ve raporlama API'leri")
public class TimesheetController {

    private final TimesheetService timesheetService;
    private final ActivityReportService activityReportService;

    private static final String DEFAULT_COMPANY = "default";

    @GetMapping
    @Operation(summary = "Tüm timesheet girişlerini getir")
    public ResponseEntity<List<TimesheetEntryResponse>> getAllTimesheets(
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(timesheetService.getAllTimesheets(companyId));
    }

    @GetMapping("/my")
    @Operation(summary = "Çalışanın kendi timesheet girişlerini getir")
    public ResponseEntity<List<TimesheetEntryResponse>> getMyTimesheets(
            @RequestParam Long employeeId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(timesheetService.getMyTimesheets(employeeId, startDate, endDate, companyId));
    }

    @GetMapping("/project/{projectId}")
    @Operation(summary = "Projenin timesheet girişlerini getir")
    public ResponseEntity<List<TimesheetEntryResponse>> getProjectTimesheets(
            @PathVariable Long projectId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(timesheetService.getProjectTimesheets(projectId, startDate, endDate, companyId));
    }

    @PostMapping
    @Operation(summary = "Yeni efor girişi oluştur")
    public ResponseEntity<TimesheetEntryResponse> createEntry(@Valid @RequestBody TimesheetEntryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(timesheetService.createEntry(request));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Efor girişini güncelle (sadece DRAFT)")
    public ResponseEntity<TimesheetEntryResponse> updateEntry(
            @PathVariable Long id,
            @Valid @RequestBody TimesheetEntryRequest request) {
        return ResponseEntity.ok(timesheetService.updateEntry(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Efor girişini sil (sadece DRAFT)")
    public ResponseEntity<Void> deleteEntry(@PathVariable Long id) {
        timesheetService.deleteEntry(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/submit")
    @Operation(summary = "Efor girişini onaya gönder")
    public ResponseEntity<TimesheetEntryResponse> submitEntry(@PathVariable Long id) {
        return ResponseEntity.ok(timesheetService.submitEntry(id));
    }

    @PutMapping("/{id}/approve")
    @Operation(summary = "Efor girişini onayla")
    public ResponseEntity<TimesheetEntryResponse> approveEntry(
            @PathVariable Long id,
            @RequestParam(defaultValue = "Yönetici") String approvedBy) {
        return ResponseEntity.ok(timesheetService.approveEntry(id, approvedBy));
    }

    @PutMapping("/{id}/reject")
    @Operation(summary = "Efor girişini reddet")
    public ResponseEntity<TimesheetEntryResponse> rejectEntry(
            @PathVariable Long id,
            @RequestParam(defaultValue = "Yönetici") String approvedBy,
            @RequestBody TimesheetApprovalRequest request) {
        return ResponseEntity.ok(timesheetService.rejectEntry(id, approvedBy, request.getRejectionReason()));
    }

    @GetMapping("/pending")
    @Operation(summary = "Yöneticinin onay bekleyen efor girişleri")
    public ResponseEntity<List<TimesheetEntryResponse>> getPendingApprovals(
            @RequestParam Long managerId,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(timesheetService.getPendingApprovals(managerId, companyId));
    }

    @GetMapping("/pending/all")
    @Operation(summary = "Tüm onay bekleyen efor girişleri (Admin)")
    public ResponseEntity<List<TimesheetEntryResponse>> getAllPendingApprovals(
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(timesheetService.getAllPendingApprovals(companyId));
    }

    @PutMapping("/bulk-submit")
    @Operation(summary = "Toplu onaya gönder")
    public ResponseEntity<List<TimesheetEntryResponse>> bulkSubmit(@RequestBody List<Long> ids) {
        return ResponseEntity.ok(timesheetService.bulkSubmit(ids));
    }

    @PutMapping("/bulk-approve")
    @Operation(summary = "Toplu onayla")
    public ResponseEntity<List<TimesheetEntryResponse>> bulkApprove(
            @RequestBody List<Long> ids,
            @RequestParam(defaultValue = "Yönetici") String approvedBy) {
        return ResponseEntity.ok(timesheetService.bulkApprove(ids, approvedBy));
    }

    @GetMapping("/employee/{employeeId}/summary")
    @Operation(summary = "Çalışanın timesheet özeti (performans verisi)")
    public ResponseEntity<EmployeeTimesheetSummaryResponse> getEmployeeSummary(@PathVariable Long employeeId) {
        return ResponseEntity.ok(timesheetService.getEmployeeSummary(employeeId));
    }

    // --- Activity Report Endpoints ---

    @PostMapping("/projects/{projectId}/reports/generate")
    @Operation(summary = "AI destekli aylık faaliyet raporu oluştur")
    public ResponseEntity<ActivityReportResponse> generateReport(
            @PathVariable Long projectId,
            @RequestParam Integer month,
            @RequestParam Integer year,
            @RequestParam(defaultValue = "Sistem") String generatedBy) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(activityReportService.generateReport(projectId, month, year, generatedBy));
    }

    @GetMapping("/projects/{projectId}/reports")
    @Operation(summary = "Projenin faaliyet raporlarını getir")
    public ResponseEntity<List<ActivityReportResponse>> getProjectReports(@PathVariable Long projectId) {
        return ResponseEntity.ok(activityReportService.getProjectReports(projectId));
    }

    @GetMapping("/projects/{projectId}/reports/{month}/{year}")
    @Operation(summary = "Belirli ay/yıl için faaliyet raporunu getir")
    public ResponseEntity<ActivityReportResponse> getReport(
            @PathVariable Long projectId,
            @PathVariable Integer month,
            @PathVariable Integer year) {
        return ResponseEntity.ok(activityReportService.getReport(projectId, month, year));
    }
}
