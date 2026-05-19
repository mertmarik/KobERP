package com.koberp.fleet.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class FleetDashboardResponse {

    private long totalVehicles;
    private long activeVehicles;
    private long passiveVehicles;
    private long urgentAlerts;      // DANGER level (0-7 days)
    private long warningAlerts;     // WARNING level (8-30 days)
    private BigDecimal totalMonthlyFuelCost;
    private BigDecimal totalMonthlyMaintenanceCost;
    private BigDecimal totalMonthlyCost;
    private List<AlertResponse> recentAlerts;
}
