package com.koberp.expense.repository;

import com.koberp.expense.entity.Project;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProjectRepository extends JpaRepository<Project, Long> {

    List<Project> findByIsActiveTrueOrderByNameAsc();

    Optional<Project> findByCode(String code);

    boolean existsByCode(String code);

    List<Project> findByIsActiveTrueAndCompanyIdOrderByNameAsc(String companyId);

    Optional<Project> findByIdAndCompanyId(Long id, String companyId);

    boolean existsByCodeAndCompanyId(String code, String companyId);
}
