package com.koberp.fleet.controller;

import com.koberp.fleet.dto.*;
import com.koberp.fleet.service.FuelService;
import com.koberp.fleet.service.MaintenanceService;
import com.koberp.fleet.service.ReportService;
import com.koberp.fleet.service.VehicleService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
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
@RequestMapping("/api/fleet")
@RequiredArgsConstructor
@Tag(name = "Filo ve Lojistik Yönetimi", description = "Araç kartları, bakım/sigorta uyarıları, yakıt tüketim analizi")
@SecurityRequirement(name = "bearer-jwt")
public class FleetController {

    private final VehicleService vehicleService;
    private final MaintenanceService maintenanceService;
    private final FuelService fuelService;
    private final ReportService reportService;
    private static final String DEFAULT_COMPANY = "default";

    // ─────────────────────────────────────────────
    // ARAÇLAR (Vehicles)
    // ─────────────────────────────────────────────

    @PostMapping("/vehicles")
    @Operation(summary = "Yeni araç ekle")
    public ResponseEntity<VehicleResponse> createVehicle(
            @Valid @RequestBody VehicleRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(vehicleService.createVehicle(request, companyId));
    }

    @GetMapping("/vehicles")
    @Operation(summary = "Araçları listele (search, status filtreli)")
    public ResponseEntity<List<VehicleResponse>> getVehicles(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(vehicleService.getAllVehicles(search, status, companyId));
    }

    @GetMapping("/vehicles/{id}")
    @Operation(summary = "Araç detayı")
    public ResponseEntity<VehicleResponse> getVehicle(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(vehicleService.getVehicle(id, companyId));
    }

    @PutMapping("/vehicles/{id}")
    @Operation(summary = "Araç güncelle")
    public ResponseEntity<VehicleResponse> updateVehicle(
            @PathVariable Long id,
            @Valid @RequestBody VehicleRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(vehicleService.updateVehicle(id, request, companyId));
    }

    @PutMapping("/vehicles/{id}/status")
    @Operation(summary = "Araç durumunu güncelle (ACTIVE/PASSIVE)")
    public ResponseEntity<VehicleResponse> updateVehicleStatus(
            @PathVariable Long id,
            @Valid @RequestBody StatusUpdateRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(vehicleService.updateStatus(id, request.getStatus(), companyId));
    }

    @DeleteMapping("/vehicles/{id}")
    @Operation(summary = "Araç sil")
    public ResponseEntity<Void> deleteVehicle(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        vehicleService.deleteVehicle(id, companyId);
        return ResponseEntity.noContent().build();
    }

    // ─────────────────────────────────────────────
    // BAKIM & SİGORTA (Maintenance)
    // ─────────────────────────────────────────────

    @PostMapping("/maintenance")
    @Operation(summary = "Yeni bakım/sigorta/muayene kaydı ekle")
    public ResponseEntity<MaintenanceRecordResponse> createMaintenanceRecord(
            @Valid @RequestBody MaintenanceRecordRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(maintenanceService.createRecord(request, companyId));
    }

    @GetMapping("/maintenance")
    @Operation(summary = "Bakım kayıtlarını listele")
    public ResponseEntity<List<MaintenanceRecordResponse>> getMaintenanceRecords(
            @RequestParam(required = false) Long vehicleId,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(maintenanceService.getAllRecords(vehicleId, type, startDate, endDate, companyId));
    }

    @GetMapping("/maintenance/{id}")
    @Operation(summary = "Bakım kaydı detayı")
    public ResponseEntity<MaintenanceRecordResponse> getMaintenanceRecord(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(maintenanceService.getRecord(id, companyId));
    }

    @PutMapping("/maintenance/{id}")
    @Operation(summary = "Bakım kaydı güncelle")
    public ResponseEntity<MaintenanceRecordResponse> updateMaintenanceRecord(
            @PathVariable Long id,
            @Valid @RequestBody MaintenanceRecordRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(maintenanceService.updateRecord(id, request, companyId));
    }

    @DeleteMapping("/maintenance/{id}")
    @Operation(summary = "Bakım kaydı sil")
    public ResponseEntity<Void> deleteMaintenanceRecord(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        maintenanceService.deleteRecord(id, companyId);
        return ResponseEntity.noContent().build();
    }

    // ─────────────────────────────────────────────
    // YAKIT TÜKETİMİ (Fuel)
    // ─────────────────────────────────────────────

    @PostMapping("/fuel")
    @Operation(summary = "Yeni yakıt alım fişi ekle")
    public ResponseEntity<FuelRecordResponse> createFuelRecord(
            @Valid @RequestBody FuelRecordRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.status(HttpStatus.CREATED).body(fuelService.createFuelRecord(request, companyId));
    }

    @GetMapping("/fuel")
    @Operation(summary = "Yakıt kayıtlarını listele")
    public ResponseEntity<List<FuelRecordResponse>> getFuelRecords(
            @RequestParam(required = false) Long vehicleId,
            @RequestParam(required = false) String fuelType,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(fuelService.getAllFuelRecords(vehicleId, fuelType, startDate, endDate, companyId));
    }

    @GetMapping("/fuel/{id}")
    @Operation(summary = "Yakıt kaydı detayı")
    public ResponseEntity<FuelRecordResponse> getFuelRecord(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(fuelService.getFuelRecord(id, companyId));
    }

    @PutMapping("/fuel/{id}")
    @Operation(summary = "Yakıt kaydı güncelle")
    public ResponseEntity<FuelRecordResponse> updateFuelRecord(
            @PathVariable Long id,
            @Valid @RequestBody FuelRecordRequest request,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(fuelService.updateFuelRecord(id, request, companyId));
    }

    @DeleteMapping("/fuel/{id}")
    @Operation(summary = "Yakıt kaydı sil")
    public ResponseEntity<Void> deleteFuelRecord(
            @PathVariable Long id,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        fuelService.deleteFuelRecord(id, companyId);
        return ResponseEntity.noContent().build();
    }

    // ─────────────────────────────────────────────
    // UYARILAR & RAPORLAR
    // ─────────────────────────────────────────────

    @GetMapping("/alerts")
    @Operation(summary = "Yaklaşan sigorta/muayene/bakım uyarıları (30 gün içinde)")
    public ResponseEntity<List<AlertResponse>> getAlerts(
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(vehicleService.getActiveAlerts(companyId));
    }

    @GetMapping("/reports/vehicle-costs")
    @Operation(summary = "Araç başına maliyet raporu (yakıt + bakım)")
    public ResponseEntity<List<VehicleCostReportResponse>> getVehicleCostReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(reportService.getVehicleCostReport(startDate, endDate, companyId));
    }

    @GetMapping("/dashboard")
    @Operation(summary = "Filo yönetimi özet dashboard")
    public ResponseEntity<FleetDashboardResponse> getDashboard(
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        return ResponseEntity.ok(reportService.getDashboard(companyId));
    }
}
