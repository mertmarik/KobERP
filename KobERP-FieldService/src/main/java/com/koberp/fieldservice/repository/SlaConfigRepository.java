package com.koberp.fieldservice.repository;

import com.koberp.fieldservice.entity.ServiceTicket;
import com.koberp.fieldservice.entity.SlaConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SlaConfigRepository extends JpaRepository<SlaConfig, Long> {

    Optional<SlaConfig> findByCategoryAndPriorityAndIsActive(
            ServiceTicket.Category category,
            ServiceTicket.Priority priority,
            boolean isActive);

    List<SlaConfig> findByIsActive(boolean isActive);
}
