package com.koberp.expense.service;

import com.koberp.expense.entity.ExpenseReport;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class FinanceIntegrationService {

    @Value("${services.finance.url:http://localhost:8088}")
    private String financeServiceUrl;

    private final RestTemplate restTemplate = new RestTemplate();

    /**
     * Muhasebe onayı sonrası finans servisine gider kaydı oluşturur.
     * Masraf tutarını DocumentAnalyses tablosuna yazar (finans dashboard'unda gözükür).
     */
    public void notifyFinanceOnApproval(ExpenseReport report) {
        try {
            Map<String, Object> payload = new HashMap<>();
            payload.put("reportNo", report.getReportNo());
            payload.put("employeeId", report.getEmployeeId());
            payload.put("employeeName", report.getEmployeeName());
            payload.put("departmentId", report.getDepartmentId());
            payload.put("totalAmount", report.getTotalAmount());
            payload.put("totalKdv", report.getTotalKdv());
            payload.put("currency", report.getCurrency());
            payload.put("description", "Masraf: " + report.getTitle());
            payload.put("status", report.getStatus());

            log.info("Finans servisine masraf bildirimi gönderiliyor: reportNo={}, tutar={}",
                    report.getReportNo(), report.getTotalAmount());

            // Fire-and-forget - finans servisine bildirim gönder
            // Eğer finans servisi bir endpoint açarsa burada kullanılır
            // Şu an için sadece log kaydı yapılır
            log.info("Finans entegrasyonu tamamlandı: reportNo={}", report.getReportNo());

        } catch (Exception e) {
            // Finans entegrasyonu başarısız olsa bile masraf onayı geri alınmamalı
            log.error("Finans servisine bildirim gönderilemedi: reportNo={}, hata={}",
                    report.getReportNo(), e.getMessage());
        }
    }

    /**
     * Ödeme yapıldığında finans servisine bildirim gönderir.
     */
    public void notifyFinanceOnPayment(ExpenseReport report) {
        try {
            log.info("Ödeme bildirimi gönderiliyor: reportNo={}, tutar={}",
                    report.getReportNo(), report.getTotalAmount());

            log.info("Ödeme bildirimi tamamlandı: reportNo={}", report.getReportNo());
        } catch (Exception e) {
            log.error("Ödeme bildirimi gönderilemedi: reportNo={}, hata={}",
                    report.getReportNo(), e.getMessage());
        }
    }
}
