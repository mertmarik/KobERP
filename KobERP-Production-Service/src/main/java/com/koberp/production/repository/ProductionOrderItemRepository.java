package com.koberp.production.repository;

import com.koberp.production.entity.ProductionOrderItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProductionOrderItemRepository extends JpaRepository<ProductionOrderItem, Long> {
    List<ProductionOrderItem> findByProductionOrderId(Long productionOrderId);
}
