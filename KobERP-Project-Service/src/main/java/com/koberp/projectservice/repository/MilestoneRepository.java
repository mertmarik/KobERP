package com.koberp.projectservice.repository;

import com.koberp.projectservice.entity.Milestone;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MilestoneRepository extends JpaRepository<Milestone, Long> {

    List<Milestone> findByProjectIdOrderBySortOrderAsc(Long projectId);

    Long countByProjectId(Long projectId);

    Long countByProjectIdAndStatus(Long projectId, Milestone.MilestoneStatus status);
}
