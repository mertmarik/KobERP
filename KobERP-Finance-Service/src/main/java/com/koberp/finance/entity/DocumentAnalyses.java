package com.koberp.finance.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "document_analyses", schema = "finance")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DocumentAnalyses {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false, length = 255)
    private String userId;

    @Column(name = "user_email", length = 255)
    private String userEmail;

    @Column(name = "tarih")
    private LocalDateTime tarih;

    @Column(name = "firma", length = 255)
    private String firma;

    @Column(name = "ucret", precision = 10, scale = 2)
    private BigDecimal ucret;

    @Column(name = "para_birimi", length = 10)
    private String paraBirimi;

    @Column(name = "vergi_miktari", precision = 10, scale = 2)
    private BigDecimal vergiMiktari;

    @Column(name = "raw_response", columnDefinition = "TEXT")
    private String rawResponse;

    @Column(name = "file_name", length = 255)
    private String fileName;

    @Column(name = "file_url", length = 500)
    private String fileUrl;

    @Column(name = "status", length = 50)
    private String status;

    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

    @Column(name = "model_used", length = 50)
    private String modelUsed;

    @Column(name = "processing_time_ms")
    private Long processingTimeMs;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "category", length = 100)
    private String category;

    @Column(name = "company_id", length = 100, nullable = false)
    private String companyId = "default";

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
        if (status == null) {
            status = "PENDING";
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
