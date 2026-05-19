package com.koberp.jobpost.service;

import com.koberp.jobpost.dto.JobApplicationRequest;
import com.koberp.jobpost.dto.JobApplicationResponse;
import com.koberp.jobpost.entity.JobApplication;
import com.koberp.jobpost.entity.JobPost;
import com.koberp.jobpost.repository.JobApplicationRepository;
import com.koberp.jobpost.repository.JobPostRepository;
import com.koberp.jobpost.util.AuthenticationUtil;
import lombok.RequiredArgsConstructor;

import org.springframework.core.io.InputStreamResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.koberp.jobpost.dto.CVUploadResponse;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class JobApplicationService {

    private final JobApplicationRepository jobApplicationRepository;
    private final JobPostRepository jobPostRepository;
    private final AuthenticationUtil authenticationUtil;
    private final MinioService minioService; // Minio servisini enjekte et

    @Transactional
    public JobApplicationResponse createApplication(JobApplicationRequest request, MultipartFile file) {
        // 1. ADIM: İlgili iş ilanını bul, companyId'yi al
        JobPost jobPost = jobPostRepository.findById(request.getJobPostingId())
                .orElseThrow(() -> new RuntimeException("İş ilanı bulunamadı: " + request.getJobPostingId()));

        // 2. ADIM: Başvuruyu Temel Bilgilerle Oluştur
        JobApplication application = new JobApplication();
        application.setJobPostingId(request.getJobPostingId());
        application.setCompanyId(jobPost.getCompanyId());
        application.setApplicantName(request.getApplicantName());
        application.setApplicantEmail(request.getApplicantEmail());
        application.setApplicantPhone(request.getApplicantPhone());
        application.setYearsExperience(request.getYearsExperience());
        application.setCoverLetter(request.getCoverLetter());
        
        if (request.getApplicationStatus() != null) {
            application.setApplicationStatus(request.getApplicationStatus());
        } else {
            application.setApplicationStatus(JobApplication.ApplicationStatus.PENDING);
        }

        // İlk kayıt (ID oluşması için)
        JobApplication savedApplication = jobApplicationRepository.save(application);

        // 3. ADIM: Dosyayı MinIO'ya Yükle
        if (file != null && !file.isEmpty()) {
            CVUploadResponse uploadResponse = minioService.uploadCV(file, savedApplication.getId());
            savedApplication.setCvFileName(uploadResponse.getFileName());
            savedApplication = jobApplicationRepository.save(savedApplication);
        }

        return new JobApplicationResponse(savedApplication);
    }

    public JobApplicationResponse getApplicationById(Integer id) {
        JobApplication application = jobApplicationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Başvuru bulunamadı: " + id));
        return new JobApplicationResponse(application);
    }

    public List<JobApplicationResponse> getAllApplications(String companyId) {
        return jobApplicationRepository.findByCompanyId(companyId).stream()
                .map(JobApplicationResponse::new)
                .collect(Collectors.toList());
    }

    public List<JobApplicationResponse> getApplicationsByJobPostId(Integer jobPostingId, String companyId) {
        return jobApplicationRepository.findByJobPostingIdAndCompanyId(jobPostingId, companyId).stream()
                .map(JobApplicationResponse::new)
                .collect(Collectors.toList());
    }

    public List<JobApplicationResponse> getApplicationsByStatus(JobApplication.ApplicationStatus status, String companyId) {
        return jobApplicationRepository.findByApplicationStatusAndCompanyId(status, companyId).stream()
                .map(JobApplicationResponse::new)
                .collect(Collectors.toList());
    }

    @Transactional
    public JobApplicationResponse acceptApplication(Integer id, Integer reviewedBy, String statusNotes) {
        JobApplication application = jobApplicationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Başvuru bulunamadı: " + id));

        // İş ilanının sahibi kontrolü
        validateJobPostOwnership(application.getJobPostingId());

        application.setApplicationStatus(JobApplication.ApplicationStatus.ACCEPTED);
        application.setStatusNotes(statusNotes);
        application.setReviewedBy(reviewedBy);
        application.setReviewedAt(LocalDateTime.now());

        JobApplication updatedApplication = jobApplicationRepository.save(application);
        return new JobApplicationResponse(updatedApplication);
    }

    @Transactional
    public JobApplicationResponse rejectApplication(Integer id, Integer reviewedBy, String statusNotes) {
        JobApplication application = jobApplicationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Başvuru bulunamadı: " + id));

        // İş ilanının sahibi kontrolü
        validateJobPostOwnership(application.getJobPostingId());

        application.setApplicationStatus(JobApplication.ApplicationStatus.REJECTED);
        application.setStatusNotes(statusNotes);
        application.setReviewedBy(reviewedBy);
        application.setReviewedAt(LocalDateTime.now());

        JobApplication updatedApplication = jobApplicationRepository.save(application);
        return new JobApplicationResponse(updatedApplication);
    }

    @Transactional
    public JobApplicationResponse updateApplicationStatus(
            Integer id, 
            JobApplication.ApplicationStatus status,
            Integer reviewedBy,
            String statusNotes
    ) {
        JobApplication application = jobApplicationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Başvuru bulunamadı: " + id));

        // İş ilanının sahibi kontrolü
        validateJobPostOwnership(application.getJobPostingId());

        application.setApplicationStatus(status);
        application.setStatusNotes(statusNotes);
        application.setReviewedBy(reviewedBy);
        application.setReviewedAt(LocalDateTime.now());

        JobApplication updatedApplication = jobApplicationRepository.save(application);
        return new JobApplicationResponse(updatedApplication);
    }

    @Transactional
    public void deleteApplication(Integer id) {
        JobApplication application = jobApplicationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Başvuru bulunamadı: " + id));
        
        // İş ilanının sahibi kontrolü
        validateJobPostOwnership(application.getJobPostingId());
        
        jobApplicationRepository.deleteById(id);
    }

    /**
     * İş ilanının sahibi olup olmadığını kontrol eder
     */
    private void validateJobPostOwnership(Integer jobPostingId) {
        JobPost jobPost = jobPostRepository.findById(jobPostingId)
                .orElseThrow(() -> new RuntimeException("İş ilanı bulunamadı: " + jobPostingId));
        
        String currentUserId = authenticationUtil.getCurrentUserId();
        if (!jobPost.getOwnerId().equals(currentUserId)) {
            throw new RuntimeException("Bu işlemi gerçekleştirme yetkiniz yok");
        }
    }
    // 1. CV İNDİRME (Sadece Minio'dan getirir)
    public InputStreamResource downloadCV(String fileName) {
        return minioService.downloadCV(fileName);
    }

    // 2. CV SİLME (Hem Minio'dan siler Hem DB'den siler)
    @Transactional
    public void deleteCV(String fileName) {
        // Önce bu dosyaya sahip başvuruyu bul
        JobApplication application = jobApplicationRepository.findByCvFileName(fileName)
                .orElseThrow(() -> new RuntimeException("Bu dosya adına sahip başvuru bulunamadı."));

        // Minio'dan fiziksel dosyayı sil
        minioService.deleteCV(fileName);

        // Veritabanındaki kaydı temizle (null yap)
        application.setCvFileName(null);
        jobApplicationRepository.save(application);
    }

    // 3. CV YENİDEN ADLANDIRMA (Minio'da değiştir + DB'yi güncelle)
    @Transactional
    public String renameCV(String oldFileName, String newFileName) {
        // Başvuruyu bul
        JobApplication application = jobApplicationRepository.findByCvFileName(oldFileName)
                .orElseThrow(() -> new RuntimeException("Bu dosya adına sahip başvuru bulunamadı."));

        // MinioService.renameCV metodu zaten eskiyi silip yeniyi oluşturuyor
        // application.getId()'yi gönderiyoruz ki unique isim bozulmasın
        String finalNewName = minioService.renameCV(oldFileName, newFileName, application.getId());

        // Veritabanındaki ismi güncelle
        application.setCvFileName(finalNewName);
        jobApplicationRepository.save(application);

        return finalNewName;
    }
}
