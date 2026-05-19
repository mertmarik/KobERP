package com.koberp.finance.client;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.*;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDate;
import java.util.Collections;
import java.util.List;
import java.util.Map;

@Component
@Slf4j
public class SalesServiceClient {

    private final RestTemplate restTemplate;

    @Value("${services.sales.url}")
    private String salesServiceUrl;

    public SalesServiceClient(RestTemplateBuilder builder) {
        this.restTemplate = builder
                .setConnectTimeout(Duration.ofSeconds(5))
                .setReadTimeout(Duration.ofSeconds(10))
                .build();
    }

    public BigDecimal getTotalRevenue() {
        try {
            ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                    salesServiceUrl + "/sales/summary",
                    HttpMethod.GET,
                    HttpEntity.EMPTY,
                    new ParameterizedTypeReference<>() {});
            if (response.getBody() != null && response.getBody().containsKey("totalRevenue")) {
                Object val = response.getBody().get("totalRevenue");
                return new BigDecimal(val.toString());
            }
        } catch (Exception e) {
            log.error("Sales Service getTotalRevenue hatası: {}", e.getMessage());
        }
        return BigDecimal.ZERO;
    }

    public List<Object[]> getMonthlyRevenue(LocalDate startDate) {
        try {
            ResponseEntity<List<Map<String, Object>>> response = restTemplate.exchange(
                    salesServiceUrl + "/sales/monthly-revenue?startDate=" + startDate,
                    HttpMethod.GET,
                    HttpEntity.EMPTY,
                    new ParameterizedTypeReference<>() {});
            if (response.getBody() == null) return Collections.emptyList();

            // Map<month, revenue> listesini Object[][] formatına çevir (Finance-Service uyumluluğu)
            return response.getBody().stream()
                    .map(row -> new Object[]{
                            row.get("month"),
                            row.get("revenue") != null ? new BigDecimal(row.get("revenue").toString()) : BigDecimal.ZERO
                    })
                    .collect(java.util.stream.Collectors.toList());
        } catch (Exception e) {
            log.error("Sales Service getMonthlyRevenue hatası: {}", e.getMessage());
            return Collections.emptyList();
        }
    }
}
