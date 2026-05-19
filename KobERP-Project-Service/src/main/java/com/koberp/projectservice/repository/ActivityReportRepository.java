package com.koberp.projectservice.repository;

import com.koberp.projectservice.entity.ActivityReport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ActivityReportRepository extends JpaRepository<ActivityReport, Long> {

    List<ActivityReport> findByProjectId(Long projectId);

    Optional<ActivityReport> findByProjectIdAndReportMonthAndReportYear(Long projectId, Integer reportMonth, Integer reportYear);
}
