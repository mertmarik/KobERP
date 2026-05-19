package com.koberp.projectservice.repository;

import com.koberp.projectservice.entity.ProjectTeamMember;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProjectTeamMemberRepository extends JpaRepository<ProjectTeamMember, Long> {

    List<ProjectTeamMember> findByProjectIdAndActiveTrue(Long projectId);

    List<ProjectTeamMember> findByEmployeeId(Long employeeId);

    List<ProjectTeamMember> findByEmployeeIdAndActiveTrue(Long employeeId);

    Optional<ProjectTeamMember> findByProjectIdAndEmployeeIdAndActiveTrue(Long projectId, Long employeeId);

    boolean existsByProjectIdAndEmployeeIdAndActiveTrue(Long projectId, Long employeeId);

    Long countByProjectIdAndActiveTrue(Long projectId);
}
