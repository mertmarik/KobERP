package com.koberp.projectservice.repository;

import com.koberp.projectservice.entity.Project;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProjectRepository extends JpaRepository<Project, Long> {

    Optional<Project> findByProjectNo(String projectNo);

    List<Project> findByStatus(Project.ProjectStatus status);
    List<Project> findByStatusAndCompanyId(Project.ProjectStatus status, String companyId);

    List<Project> findByProjectManagerId(Long projectManagerId);
    List<Project> findByProjectManagerIdAndCompanyId(Long projectManagerId, String companyId);

    List<Project> findAllByCompanyId(String companyId);
    Optional<Project> findByIdAndCompanyId(Long id, String companyId);

    @Query("SELECT p FROM Project p WHERE " +
           "LOWER(p.title) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(p.customerName) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(p.projectNo) LIKE LOWER(CONCAT('%', :query, '%'))")
    List<Project> searchProjects(@Param("query") String query);

    @Query("SELECT p FROM Project p WHERE p.companyId = :companyId AND (" +
           "LOWER(p.title) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(p.customerName) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
           "LOWER(p.projectNo) LIKE LOWER(CONCAT('%', :query, '%')))")
    List<Project> searchProjectsByCompanyId(@Param("query") String query, @Param("companyId") String companyId);

    @Query("SELECT COUNT(p) FROM Project p WHERE p.status = :status")
    Long countByStatus(@Param("status") Project.ProjectStatus status);

    boolean existsByProjectNo(String projectNo);
}
