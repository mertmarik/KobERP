package com.koberp.qualityservice.repository;

import com.koberp.qualityservice.entity.DofTask;
import com.koberp.qualityservice.entity.enums.TaskStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DofTaskRepository extends JpaRepository<DofTask, Long> {

    List<DofTask> findByDofRecordId(Long dofRecordId);

    List<DofTask> findByAssignedTo(String assignedTo);

    List<DofTask> findByDofRecordIdAndStatus(Long dofRecordId, TaskStatus status);
}
