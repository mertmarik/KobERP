package com.koberp.production.service;

import com.koberp.production.dto.CapacityCheckResponse;
import com.koberp.production.entity.*;
import com.koberp.production.exception.ResourceNotFoundException;
import com.koberp.production.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class CapacityService {

    private final ProductionOrderRepository productionOrderRepository;
    private final BomRepository bomRepository;

    @Transactional(readOnly = true)
    public CapacityCheckResponse checkCapacity(Long productionOrderId) {
        ProductionOrder order = productionOrderRepository.findById(productionOrderId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Production order not found with id: " + productionOrderId));

        Bom bom = bomRepository.findById(order.getBomId())
                .orElseThrow(() -> new ResourceNotFoundException("BOM not found with id: " + order.getBomId()));

        BigDecimal multiplier = order.getQuantity().divide(bom.getOutputQuantity(), 4, RoundingMode.HALF_UP);

        long availableDays = 1;
        if (order.getPlannedStartDate() != null && order.getPlannedEndDate() != null) {
            availableDays = Math.max(1, ChronoUnit.DAYS.between(order.getPlannedStartDate(), order.getPlannedEndDate()));
        }

        List<CapacityCheckResponse.WorkstationLoad> loads = new ArrayList<>();
        boolean allSufficient = true;

        for (BomRouting routing : bom.getRoutings()) {
            Workstation ws = routing.getWorkstation();
            int durationPerUnit = routing.getDurationMinutes() != null ? routing.getDurationMinutes() : 0;
            int totalRequiredMinutes = BigDecimal.valueOf(durationPerUnit).multiply(multiplier)
                    .setScale(0, RoundingMode.CEILING).intValue();

            int dailyCapacityMinutes = ws.getDailyCapacity() != null ? ws.getDailyCapacity() * durationPerUnit : 480;
            int daysRequired = dailyCapacityMinutes > 0
                    ? (int) Math.ceil((double) totalRequiredMinutes / dailyCapacityMinutes)
                    : 1;

            boolean exceeded = daysRequired > availableDays;
            if (exceeded) allSufficient = false;

            String warning = exceeded
                    ? String.format("%s kapasitesi aşıldı! %d gün gerekli, %d gün mevcut.",
                            ws.getName(), daysRequired, availableDays)
                    : null;

            loads.add(CapacityCheckResponse.WorkstationLoad.builder()
                    .workstationId(ws.getId())
                    .workstationName(ws.getName())
                    .operationName(routing.getOperationName())
                    .requiredMinutes(durationPerUnit)
                    .dailyCapacityMinutes(dailyCapacityMinutes)
                    .productionQuantity(order.getQuantity())
                    .totalRequiredMinutes(totalRequiredMinutes)
                    .daysRequired(daysRequired)
                    .availableDays((int) availableDays)
                    .capacityExceeded(exceeded)
                    .warning(warning)
                    .build());
        }

        return CapacityCheckResponse.builder()
                .productionOrderId(order.getId())
                .orderNo(order.getOrderNo())
                .capacitySufficient(allSufficient)
                .workstationLoads(loads)
                .build();
    }
}
