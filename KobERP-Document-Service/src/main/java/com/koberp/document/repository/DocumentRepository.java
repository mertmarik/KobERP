package com.koberp.document.repository;

import com.koberp.document.entity.Document;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DocumentRepository extends JpaRepository<Document, Long> {

    List<Document> findByUploadedByAndIsActiveTrue(String uploadedBy);

    List<Document> findByIsActiveTrueAndCompanyId(String companyId);

    Optional<Document> findByIdAndIsActiveTrue(Long id);

    Optional<Document> findByIdAndIsActiveTrueAndCompanyId(Long id, String companyId);

    List<Document> findByCategoryAndIsActiveTrue(String category);

    List<Document> findByCategoryAndIsActiveTrueAndCompanyId(String category, String companyId);

    List<Document> findByFileNameContainingIgnoreCaseAndIsActiveTrue(String fileName);

    List<Document> findByFileNameContainingIgnoreCaseAndIsActiveTrueAndCompanyId(String fileName, String companyId);

    List<Document> findTop5ByUploadedByAndIsActiveTrueOrderByUpdatedAtDesc(String uploadedBy);
}
