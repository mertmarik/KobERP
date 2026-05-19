package com.koberp.expense.repository;

import com.koberp.expense.entity.BudgetLimit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BudgetLimitRepository extends JpaRepository<BudgetLimit, Long> {

    List<BudgetLimit> findByTargetTypeAndTargetIdAndIsActiveTrue(String targetType, String targetId);

    List<BudgetLimit> findByTargetTypeAndIsActiveTrueOrderByTargetNameAsc(String targetType);

    List<BudgetLimit> findByIsActiveTrueOrderByTargetTypeAscTargetNameAsc();

    List<BudgetLimit> findByIsActiveTrueAndCompanyIdOrderByTargetTypeAscTargetNameAsc(String companyId);

    Optional<BudgetLimit> findByIdAndCompanyId(Long id, String companyId);
}
