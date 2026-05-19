package com.koberp.jobpost.repository;

import com.koberp.jobpost.entity.JobPost;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface JobPostRepository extends JpaRepository<JobPost, Integer> {
    
    List<JobPost> findByOwnerId(String ownerId);
    
    List<JobPost> findByCompanyId(String companyId);
    
    Optional<JobPost> findByIdAndCompanyId(Integer id, String companyId);
    
    List<JobPost> findByPostStatusAndCompanyId(JobPost.PostStatus postStatus, String companyId);
}
