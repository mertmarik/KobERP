package com.koberp.fleet.service;

import com.koberp.fleet.dto.AlertResponse;
import com.koberp.fleet.dto.FleetDashboardResponse;
import com.koberp.fleet.dto.VehicleCostReportResponse;
import com.koberp.fleet.entity.Vehicle;
import com.koberp.fleet.repository.FuelRecordRepository;
import com.koberp.fleet.repository.MaintenanceRepository;
import com.koberp.fleet.repository.VehicleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReportService {

    private final VehicleRepository vehicleRepository;
    private final MaintenanceRepository maintenanceRepository;
    private final FuelRecordRepository fuelRecordRepository;
    private final VehicleService vehicleService;

    public List<VehicleCostReportResponse> getVehicleCostReport(LocalDate startDate, LocalDate endDate, String companyId) {
        List<Vehicle> vehicles = vehicleRepository.findAllByCompanyId(companyId);
        List<VehicleCostReportResponse> reports = new ArrayList<>();

        for (Vehicle v : vehicles) {
            BigDecimal fuelCost = fuelRecordRepository.sumCostByVehicleId(v.getId(), startDate, endDate);
            BigDecimal maintenanceCost = maintenanceRepository.sumCostByVehicleId(v.getId(), startDate, endDate);
            BigDecimal totalLiters = fuelRecordRepository.sumLitersByVehicleId(v.getId(), startDate, endDate);
            BigDecimal totalCost = fuelCost.add(maintenanceCost);

            // Calculate km driven from fuel records in period
            List<com.koberp.fleet.entity.FuelRecord> fuelRecords =
                    fuelRecordRepository.findByFilters(companyId, v.getId(), null, startDate, endDate);

            Integer totalKm = null;
            BigDecimal avgFuel = null;
            if (fuelRecords.size() >= 2) {
                int maxKm = fuelRecords.stream().mapToInt(com.koberp.fleet.entity.FuelRecord::getCurrentKm).max().orElse(0);
                int minKm = fuelRecords.stream().mapToInt(com.koberp.fleet.entity.FuelRecord::getCurrentKm).min().orElse(0);
                totalKm = maxKm - minKm;
                if (totalKm > 0 && totalLiters.compareTo(BigDecimal.ZERO) > 0) {
                    avgFuel = totalLiters
                            .multiply(BigDecimal.valueOf(100))
                            .divide(BigDecimal.valueOf(totalKm), 2, RoundingMode.HALF_UP);
                }
            }

            VehicleCostReportResponse report = new VehicleCostReportResponse(
                    v.getId(),
                    v.getPlateNumber(),
                    v.getBrand(),
                    v.getModel(),
                    v.getAssignedEmployeeName(),
                    fuelCost,
                    maintenanceCost,
                    totalCost,
                    totalLiters,
                    totalKm,
                    avgFuel
            );
            reports.add(report);
        }

        reports.sort((a, b) -> b.getTotalCost().compareTo(a.getTotalCost()));
        return reports;
    }

    public FleetDashboardResponse getDashboard(String companyId) {
        long totalVehicles = vehicleRepository.countByCompanyId(companyId);
        long activeVehicles = vehicleRepository.countByStatusAndCompanyId("ACTIVE", companyId);
        long passiveVehicles = totalVehicles - activeVehicles;

        List<AlertResponse> alerts = vehicleService.getActiveAlerts(companyId);
        long urgentAlerts = alerts.stream().filter(a -> "DANGER".equals(a.getAlertLevel())).count();
        long warningAlerts = alerts.stream().filter(a -> "WARNING".equals(a.getAlertLevel())).count();

        LocalDate firstDayOfMonth = LocalDate.now().withDayOfMonth(1);
        LocalDate today = LocalDate.now();

        BigDecimal monthlyFuelCost = fuelRecordRepository.sumTotalCostByCompanyAndDateRange(companyId, firstDayOfMonth, today);
        BigDecimal monthlyMaintenanceCost = maintenanceRepository.sumTotalCostByCompanyAndDateRange(companyId, firstDayOfMonth, today);
        BigDecimal totalMonthlyCost = monthlyFuelCost.add(monthlyMaintenanceCost);

        List<AlertResponse> recentAlerts = alerts.stream().limit(5).collect(Collectors.toList());

        return new FleetDashboardResponse(
                totalVehicles,
                activeVehicles,
                passiveVehicles,
                urgentAlerts,
                warningAlerts,
                monthlyFuelCost,
                monthlyMaintenanceCost,
                totalMonthlyCost,
                recentAlerts
        );
    }
}
