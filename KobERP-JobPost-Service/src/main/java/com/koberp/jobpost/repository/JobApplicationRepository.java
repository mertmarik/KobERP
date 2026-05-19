package com.koberp.jobpost.repository;
import java.util.Optional;
import com.koberp.jobpost.entity.JobApplication;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface JobApplicationRepository extends JpaRepository<JobApplication, Integer> {
    
    List<JobApplication> findByJobPostingId(Integer jobPostingId);
    Optional<JobApplication> findByCvFileName(String cvFileName);   
    List<JobApplication> findByApplicationStatus(JobApplication.ApplicationStatus applicationStatus);
    
    List<JobApplication> findByJobPostingIdAndApplicationStatus(
        Integer jobPostingId, 
        JobApplication.ApplicationStatus applicationStatus
    );
    
    long countByJobPostingId(Integer jobPostingId);

    List<JobApplication> findByCompanyId(String companyId);
    Optional<JobApplication> findByIdAndCompanyId(Integer id, String companyId);
    List<JobApplication> findByJobPostingIdAndCompanyId(Integer jobPostingId, String companyId);
    List<JobApplication> findByApplicationStatusAndCompanyId(JobApplication.ApplicationStatus status, String companyId);
}
