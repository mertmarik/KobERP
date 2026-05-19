package com.koberp.production.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "production_order_items", schema = "production")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductionOrderItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "production_order_id", nullable = false)
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private ProductionOrder productionOrder;

    @Column(name = "stock_item_id")
    private Long stockItemId;

    @Column(name = "stock_code", length = 20)
    private String stockCode;

    @Column(name = "item_name", length = 255)
    private String itemName;

    @Column(name = "required_quantity", precision = 10, scale = 4, nullable = false)
    private BigDecimal requiredQuantity;

    @Column(name = "unit", length = 50)
    private String unit;
}
