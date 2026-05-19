package com.koberp.stockservice.service;

import com.koberp.stockservice.entity.CountStatus;
import com.koberp.stockservice.entity.StockCount;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

public final class StockCountSpecification {

    private StockCountSpecification() {
    }

    public static Specification<StockCount> withFilters(
            CountStatus status,
            String warehouse,
            LocalDate startDate,
            LocalDate endDate,
            String companyId) {

        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (companyId != null && !companyId.isBlank()) {
                predicates.add(cb.equal(root.get("companyId"), companyId));
            }

            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }

            if (warehouse != null && !warehouse.isBlank()) {
                predicates.add(cb.equal(root.get("warehouse"), warehouse));
            }

            if (startDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("startDate"), startDate));
            }

            if (endDate != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("startDate"), endDate));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
