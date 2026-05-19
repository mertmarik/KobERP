package com.koberp.production.dto;

import lombok.*;
import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CapacityCheckResponse {
    private Long productionOrderId;
    private String orderNo;
    private boolean capacitySufficient;
    private List<WorkstationLoad> workstationLoads;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class WorkstationLoad {
        private Long workstationId;
        private String workstationName;
        private String operationName;
        private Integer requiredMinutes;
        private Integer dailyCapacityMinutes;
        private BigDecimal productionQuantity;
        private Integer totalRequiredMinutes;
        private Integer daysRequired;
        private Integer availableDays;
        private boolean capacityExceeded;
        private String warning;
    }
}
