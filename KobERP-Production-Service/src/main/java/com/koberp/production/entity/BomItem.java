package com.koberp.production.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Entity
@Table(name = "bom_items", schema = "production")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BomItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bom_id", nullable = false)
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private Bom bom;

    @Column(name = "stock_item_id")
    private Long stockItemId;

    @Column(name = "stock_code", length = 20)
    private String stockCode;

    @Column(name = "item_name", length = 255)
    private String itemName;

    @Column(name = "quantity", precision = 10, scale = 4, nullable = false)
    private BigDecimal quantity;

    @Column(name = "unit", length = 50)
    private String unit;

    @Column(name = "waste_percentage", precision = 5, scale = 2)
    private BigDecimal wastePercentage;

    @Column(name = "effective_quantity", precision = 10, scale = 4)
    private BigDecimal effectiveQuantity;

    @PrePersist
    @PreUpdate
    protected void calculateEffectiveQuantity() {
        if (wastePercentage == null) wastePercentage = BigDecimal.ZERO;
        BigDecimal wasteFactor = BigDecimal.ONE.add(
                wastePercentage.divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP));
        effectiveQuantity = quantity.multiply(wasteFactor).setScale(4, RoundingMode.HALF_UP);
    }
}
