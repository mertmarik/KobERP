package com.koberp.production.repository;

import com.koberp.production.entity.CostType;
import com.koberp.production.entity.ProductionCost;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

@Repository
public interface ProductionCostRepository extends JpaRepository<ProductionCost, Long> {
    List<ProductionCost> findByProductionOrderId(Long productionOrderId);
    List<ProductionCost> findByProductionOrderIdAndCostType(Long productionOrderId, CostType costType);

    @Query("SELECT COALESCE(SUM(pc.amount), 0) FROM ProductionCost pc WHERE pc.productionOrderId = :orderId")
    BigDecimal sumByProductionOrderId(Long orderId);

    @Query("SELECT COALESCE(SUM(pc.amount), 0) FROM ProductionCost pc " +
           "WHERE pc.productionOrderId = :orderId AND pc.costType = :costType")
    BigDecimal sumByProductionOrderIdAndCostType(Long orderId, CostType costType);
}
