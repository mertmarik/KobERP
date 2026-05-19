package com.koberp.expense.repository;

import com.koberp.expense.entity.AnomalyRule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AnomalyRuleRepository extends JpaRepository<AnomalyRule, Long> {

    Optional<AnomalyRule> findByCategoryAndIsActiveTrue(String category);

    List<AnomalyRule> findByIsActiveTrueOrderByCategoryAsc();
}
