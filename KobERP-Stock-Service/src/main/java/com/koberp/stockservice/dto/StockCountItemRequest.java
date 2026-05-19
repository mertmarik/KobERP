package com.koberp.stockservice.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StockCountItemRequest {

    @NotEmpty(message = "Items list cannot be empty")
    @Valid
    private List<CountItemEntry> items;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CountItemEntry {

        @NotNull(message = "Stock item ID is required")
        private Long stockItemId;

        @NotNull(message = "Counted value is required")
        private BigDecimal counted;
    }
}
