package com.koberp.production.repository;

import com.koberp.production.entity.BomRouting;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BomRoutingRepository extends JpaRepository<BomRouting, Long> {
    List<BomRouting> findByBomIdOrderByStepOrderAsc(Long bomId);
}
