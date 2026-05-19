package com.koberp.stockservice.service;

import com.koberp.stockservice.entity.MovementType;
import com.koberp.stockservice.entity.StockMovement;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public final class StockMovementSpecification {

    private StockMovementSpecification() {
    }

    public static Specification<StockMovement> withFilters(
            String search,
            MovementType movementType,
            String stockCode,
            LocalDateTime startDate,
            LocalDateTime endDate,
            String companyId) {

        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (companyId != null && !companyId.isBlank()) {
                predicates.add(cb.equal(root.get("stockItem").get("companyId"), companyId));
            }

            if (movementType != null) {
                predicates.add(cb.equal(root.get("movementType"), movementType));
            }

            if (stockCode != null && !stockCode.isBlank()) {
                predicates.add(cb.equal(root.get("stockItem").get("stockCode"), stockCode));
            }

            if (startDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("movementDate"), startDate));
            }

            if (endDate != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("movementDate"), endDate));
            }

            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.toLowerCase() + "%";
                Predicate searchPredicate = cb.or(
                        cb.like(cb.lower(root.get("stockItem").get("name")), pattern),
                        cb.like(cb.lower(root.get("stockItem").get("stockCode")), pattern),
                        cb.like(cb.lower(root.get("documentNo")), pattern),
                        cb.like(cb.lower(root.get("operator")), pattern),
                        cb.like(cb.lower(root.get("description")), pattern)
                );
                predicates.add(searchPredicate);
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
