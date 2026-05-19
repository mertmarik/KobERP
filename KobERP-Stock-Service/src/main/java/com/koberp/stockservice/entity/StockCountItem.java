package com.koberp.stockservice.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Entity
@Table(name = "stock_count_items", schema = "stock")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StockCountItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "stock_count_id", nullable = false)
    private StockCount stockCount;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "stock_item_id", nullable = false)
    private StockItem stockItem;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal expected;

    @Column(precision = 12, scale = 2)
    private BigDecimal counted;

    @Column(precision = 12, scale = 2)
    private BigDecimal diff;
}
