package com.koberp.projectservice.service;

import com.koberp.projectservice.dto.ActivityReportResponse;
import com.koberp.projectservice.entity.ActivityReport;
import com.koberp.projectservice.entity.Project;
import com.koberp.projectservice.entity.TimesheetEntry;
import com.koberp.projectservice.exception.ResourceNotFoundException;
import com.koberp.projectservice.repository.ActivityReportRepository;
import com.koberp.projectservice.repository.ProjectRepository;
import com.koberp.projectservice.repository.TimesheetEntryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class ActivityReportService {

    private final ActivityReportRepository activityReportRepository;
    private final ProjectRepository projectRepository;
    private final TimesheetEntryRepository timesheetEntryRepository;
    private final RestTemplate restTemplate;

    @Value("${services.ai.url}")
    private String aiServiceUrl;

    public ActivityReportResponse generateReport(Long projectId, Integer month, Integer year, String generatedBy) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Proje bulunamadı: " + projectId));

        // Get approved timesheets for the given month
        LocalDate startDate = LocalDate.of(year, month, 1);
        LocalDate endDate = startDate.plusMonths(1).minusDays(1);

        List<TimesheetEntry> entries = timesheetEntryRepository
                .findByProjectIdAndWorkDateBetween(projectId, startDate, endDate)
                .stream()
                .filter(e -> e.getStatus() == TimesheetEntry.TimesheetStatus.APPROVED)
                .collect(Collectors.toList());

        // Build raw data from timesheet descriptions
        StringBuilder rawData = new StringBuilder();
        for (TimesheetEntry entry : entries) {
            rawData.append(String.format("[%s] %s (%s saat): %s\n",
                    entry.getWorkDate(),
                    entry.getEmployeeName(),
                    entry.getHoursWorked(),
                    entry.getDescription() != null ? entry.getDescription() : ""));
        }

        // Generate report content (try AI, fallback to manual)
        String generatedContent;
        try {
            generatedContent = generateWithAI(project, rawData.toString(), month, year);
        } catch (Exception e) {
            log.warn("AI rapor üretimi başarısız, manuel rapor oluşturuluyor: {}", e.getMessage());
            generatedContent = generateManualReport(project, entries, month, year);
        }

        // Save or update report
        ActivityReport report = activityReportRepository
                .findByProjectIdAndReportMonthAndReportYear(projectId, month, year)
                .orElse(ActivityReport.builder()
                        .projectId(projectId)
                        .customerName(project.getCustomerName())
                        .reportMonth(month)
                        .reportYear(year)
                        .build());

        report.setGeneratedContent(generatedContent);
        report.setRawTimesheetData(rawData.toString());
        report.setGeneratedAt(LocalDateTime.now());
        report.setGeneratedBy(generatedBy);

        ActivityReport saved = activityReportRepository.save(report);
        log.info("Faaliyet raporu oluşturuldu: Proje {} - {}/{}", project.getProjectNo(), month, year);
        return toResponse(saved);
    }

    public ActivityReportResponse getReport(Long projectId, Integer month, Integer year) {
        ActivityReport report = activityReportRepository
                .findByProjectIdAndReportMonthAndReportYear(projectId, month, year)
                .orElseThrow(() -> new ResourceNotFoundException(
                        String.format("Rapor bulunamadı: Proje %d - %d/%d", projectId, month, year)));
        return toResponse(report);
    }

    public List<ActivityReportResponse> getProjectReports(Long projectId) {
        return activityReportRepository.findByProjectId(projectId).stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    private String generateWithAI(Project project, String rawData, int month, int year) {
        String prompt = String.format(
                "Aşağıdaki timesheet verilerini kullanarak '%s' müşterisi için %d/%d ayına ait " +
                "profesyonel bir aylık faaliyet raporu oluştur. Rapor Türkçe olmalı, " +
                "yapılan işleri kategorize etmeli ve özet sunmalıdır.\n\n" +
                "Proje: %s\n\nTimesheet Verileri:\n%s",
                project.getCustomerName(), month, year, project.getTitle(), rawData);

        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("message", prompt);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(requestBody, headers);
        ResponseEntity<Map> response = restTemplate.postForEntity(aiServiceUrl + "/chat", entity, Map.class);

        if (response.getBody() != null && response.getBody().containsKey("response")) {
            return (String) response.getBody().get("response");
        }
        throw new RuntimeException("AI servisinden yanıt alınamadı");
    }

    private String generateManualReport(Project project, List<TimesheetEntry> entries, int month, int year) {
        StringBuilder sb = new StringBuilder();
        sb.append(String.format("# %s - Aylık Faaliyet Raporu (%d/%d)\n\n", project.getTitle(), month, year));
        sb.append(String.format("**Müşteri:** %s\n\n", project.getCustomerName()));
        sb.append("## Yapılan Çalışmalar\n\n");

        Map<String, List<TimesheetEntry>> byEmployee = entries.stream()
                .collect(Collectors.groupingBy(TimesheetEntry::getEmployeeName));

        for (Map.Entry<String, List<TimesheetEntry>> empEntry : byEmployee.entrySet()) {
            sb.append(String.format("### %s\n", empEntry.getKey()));
            for (TimesheetEntry te : empEntry.getValue()) {
                sb.append(String.format("- **%s** (%s saat): %s\n",
                        te.getWorkDate(), te.getHoursWorked(),
                        te.getDescription() != null ? te.getDescription() : "Detay belirtilmemiş"));
            }
            sb.append("\n");
        }

        double totalHours = entries.stream()
                .mapToDouble(e -> e.getHoursWorked().doubleValue())
                .sum();
        sb.append(String.format("## Özet\n\n- **Toplam Çalışma Saati:** %.1f saat\n", totalHours));
        sb.append(String.format("- **Çalışan Sayısı:** %d kişi\n", byEmployee.size()));

        return sb.toString();
    }

    private ActivityReportResponse toResponse(ActivityReport report) {
        return ActivityReportResponse.builder()
                .id(report.getId())
                .projectId(report.getProjectId())
                .customerName(report.getCustomerName())
                .reportMonth(report.getReportMonth())
                .reportYear(report.getReportYear())
                .generatedContent(report.getGeneratedContent())
                .generatedAt(report.getGeneratedAt())
                .generatedBy(report.getGeneratedBy())
                .build();
    }
}
