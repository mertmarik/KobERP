package com.koberp.jobpost.controller;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.koberp.jobpost.dto.ApplicationStatusUpdateRequest;
import com.koberp.jobpost.dto.JobApplicationRequest;
import com.koberp.jobpost.dto.JobApplicationResponse;
import com.koberp.jobpost.entity.JobApplication;
import com.koberp.jobpost.service.JobApplicationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RequestHeader;

import java.util.List;

@RestController
@RequestMapping("/api/applications")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Tag(name = "Başvuru Yönetimi", description = "İş ilanı başvurularını yönetme işlemleri")
@SecurityRequirement(name = "bearerAuth")
public class JobApplicationController {

    private final JobApplicationService jobApplicationService;
    private static final String DEFAULT_COMPANY = "default";

    @Operation(
            summary = "Yeni Başvuru Oluştur",
            description = "Bir iş ilanına yeni başvuru oluşturur"
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "Başvuru başarıyla oluşturuldu"),
            @ApiResponse(responseCode = "400", description = "Geçersiz istek parametreleri")
    })
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE) // ÖNEMLİ: Multipart olduğunu belirtiyoruz
    public ResponseEntity<JobApplicationResponse> createApplication(
            @RequestPart("application") String applicationString, // JSON string olarak alacağız (Postman kolaylığı için)
            @RequestPart("file") MultipartFile file // Dosyayı alıyoruz
    ) throws JsonProcessingException {
        
        // String olarak gelen JSON'ı nesneye çeviriyoruz (Best Practice)
        ObjectMapper mapper = new ObjectMapper();
        JobApplicationRequest request = mapper.readValue(applicationString, JobApplicationRequest.class);

        // Service'e hem request nesnesini hem de dosyayı gönderiyoruz
        JobApplicationResponse response = jobApplicationService.createApplication(request, file);
        
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @Operation(
            summary = "Tüm Başvuruları Listele",
            description = "Sistemdeki tüm başvuruları getirir"
    )
    @GetMapping
    public ResponseEntity<List<JobApplicationResponse>> getAllApplications(
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        List<JobApplicationResponse> applications = jobApplicationService.getAllApplications(companyId);
        return ResponseEntity.ok(applications);
    }

    @Operation(
            summary = "Başvuru Detayı",
            description = "ID'ye göre belirli bir başvurunun detaylarını getirir"
    )
    @GetMapping("/{id}")
    public ResponseEntity<JobApplicationResponse> getApplicationById(
            @Parameter(description = "Başvuru ID'si") @PathVariable Integer id
    ) {
        JobApplicationResponse application = jobApplicationService.getApplicationById(id);
        return ResponseEntity.ok(application);
    }

    @Operation(
            summary = "İş İlanına Göre Başvurular",
            description = "Belirli bir iş ilanına yapılan tüm başvuruları getirir (Sadece ilanın sahibi görebilir)"
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Başarılı"),
            @ApiResponse(responseCode = "403", description = "Bu iş ilanının başvurularını görüntüleme yetkiniz yok")
    })
    @GetMapping("/job-post/{jobPostingId}")
    public ResponseEntity<List<JobApplicationResponse>> getApplicationsByJobPostId(
            @Parameter(description = "İş ilanı ID'si") @PathVariable Integer jobPostingId,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        List<JobApplicationResponse> applications = jobApplicationService.getApplicationsByJobPostId(jobPostingId, companyId);
        return ResponseEntity.ok(applications);
    }

    @Operation(
            summary = "Duruma Göre Başvurular",
            description = "Başvuruları durumuna göre filtreler (PENDING: Bekliyor, ACCEPTED: Kabul Edildi, REJECTED: Reddedildi)"
    )
    @GetMapping("/status/{status}")
    public ResponseEntity<List<JobApplicationResponse>> getApplicationsByStatus(
            @Parameter(description = "Başvuru durumu") @PathVariable JobApplication.ApplicationStatus status,
            @RequestHeader(value = "X-Company-Id", defaultValue = DEFAULT_COMPANY) String companyId) {
        List<JobApplicationResponse> applications = jobApplicationService.getApplicationsByStatus(status, companyId);
        return ResponseEntity.ok(applications);
    }

    @Operation(
            summary = "Başvuruyu Kabul Et",
            description = "Bir başvuruyu kabul eder (Sadece ilanın sahibi kabul edebilir)"
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Başvuru başarıyla kabul edildi"),
            @ApiResponse(responseCode = "403", description = "Bu işlemi gerçekleştirme yetkiniz yok"),
            @ApiResponse(responseCode = "404", description = "Başvuru bulunamadı")
    })
    @PatchMapping("/{id}/accept")
    public ResponseEntity<JobApplicationResponse> acceptApplication(
            @Parameter(description = "Başvuru ID'si") @PathVariable Integer id,
            @Valid @RequestBody ApplicationStatusUpdateRequest request
    ) {
        JobApplicationResponse response = jobApplicationService.acceptApplication(
                id,
                request.getReviewedBy(),
                request.getStatusNotes()
        );
        return ResponseEntity.ok(response);
    }

    @Operation(
            summary = "Başvuruyu Reddet",
            description = "Bir başvuruyu reddeder (Sadece ilanın sahibi reddedebilir)"
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Başvuru başarıyla reddedildi"),
            @ApiResponse(responseCode = "403", description = "Bu işlemi gerçekleştirme yetkiniz yok"),
            @ApiResponse(responseCode = "404", description = "Başvuru bulunamadı")
    })
    @PatchMapping("/{id}/reject")
    public ResponseEntity<JobApplicationResponse> rejectApplication(
            @Parameter(description = "Başvuru ID'si") @PathVariable Integer id,
            @Valid @RequestBody ApplicationStatusUpdateRequest request
    ) {
        JobApplicationResponse response = jobApplicationService.rejectApplication(
                id,
                request.getReviewedBy(),
                request.getStatusNotes()
        );
        return ResponseEntity.ok(response);
    }

    @Operation(
            summary = "Başvuru Durumunu Güncelle",
            description = "Başvurunun durumunu günceller"
    )
    @PatchMapping("/{id}/status")
    public ResponseEntity<JobApplicationResponse> updateApplicationStatus(
            @Parameter(description = "Başvuru ID'si") @PathVariable Integer id,
            @Valid @RequestBody ApplicationStatusUpdateRequest request
    ) {
        JobApplicationResponse response = jobApplicationService.updateApplicationStatus(
                id,
                request.getApplicationStatus(),
                request.getReviewedBy(),
                request.getStatusNotes()
        );
        return ResponseEntity.ok(response);
    }

    @Operation(
            summary = "Başvuruyu Sil",
            description = "Bir başvuruyu siler (Sadece ilanın sahibi silebilir)"
    )
    @ApiResponses(value = {
            @ApiResponse(responseCode = "204", description = "Başvuru başarıyla silindi"),
            @ApiResponse(responseCode = "403", description = "Bu işlemi gerçekleştirme yetkiniz yok"),
            @ApiResponse(responseCode = "404", description = "Başvuru bulunamadı")
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteApplication(
            @Parameter(description = "Başvuru ID'si") @PathVariable Integer id
    ) {
        jobApplicationService.deleteApplication(id);
        return ResponseEntity.noContent().build();
    }
}
