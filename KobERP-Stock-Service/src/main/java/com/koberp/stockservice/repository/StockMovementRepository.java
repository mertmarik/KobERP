package com.koberp.stockservice.repository;

import com.koberp.stockservice.entity.MovementType;
import com.koberp.stockservice.entity.StockMovement;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface StockMovementRepository extends JpaRepository<StockMovement, Long>, JpaSpecificationExecutor<StockMovement> {

    long countByMovementDateBetween(LocalDateTime start, LocalDateTime end);

    long countByMovementTypeAndMovementDateBetween(MovementType movementType, LocalDateTime start, LocalDateTime end);

    Optional<StockMovement> findByIdAndCompanyId(Long id, String companyId);

    List<StockMovement> findByCompanyId(String companyId);
}
