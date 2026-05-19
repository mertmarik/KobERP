package com.koberp.projectservice.service;

import lombok.Getter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Map;
import java.util.Optional;

/**
 * Employee Service ile konuşmak için merkezi yardımcı servis.
 * Çalışan adı ve saatlik maliyeti (aylık maaş / 160) Employee Service'ten çeker.
 * Bu sınıf tüm inter-service çağrıları tek noktada toplar, böylece timeout / hata yönetimi
 * ve loglama davranışı tutarlı olur.
 */
@Service
@Slf4j
public class EmployeeInfoService {

    /** Aylık maaş bu sabite bölünerek saatlik ücret hesaplanır. */
    public static final BigDecimal STANDARD_MONTHLY_HOURS = new BigDecimal("160");

    private final RestTemplate restTemplate;

    @Value("${services.employee.url}")
    private String employeeServiceUrl;

    public EmployeeInfoService(@Qualifier("employeeRestTemplate") RestTemplate restTemplate) {
        this.restTemplate = restTemplate;
    }

    /**
     * Employee Service'ten çalışan bilgisini çek.
     * Ağ hatası / zaman aşımı / 404 gibi durumlarda Optional.empty() döner, exception fırlatmaz.
     */
    public Optional<EmployeeInfo> fetchEmployee(Long employeeId) {
        if (employeeId == null) {
            return Optional.empty();
        }
        String url = employeeServiceUrl + "/internal/employees/" + employeeId;
        try {
            ResponseEntity<Map> response = restTemplate.getForEntity(url, Map.class);
            Map body = response.getBody();
            if (body == null) {
                log.warn("Employee Service boş gövde döndürdü (employeeId={}, url={})", employeeId, url);
                return Optional.empty();
            }

            String firstName = asString(body.get("firstName"));
            String lastName = asString(body.get("lastName"));
            String fullName = (firstName + " " + lastName).trim();
            if (fullName.isEmpty()) {
                // DTO'da "fullName" alanı olabilir, oraya da bak
                fullName = asString(body.get("fullName")).trim();
            }

            BigDecimal salary = asBigDecimal(body.get("salary"));
            BigDecimal hourlyCost = null;
            if (salary != null && salary.compareTo(BigDecimal.ZERO) > 0) {
                hourlyCost = salary.divide(STANDARD_MONTHLY_HOURS, 2, RoundingMode.HALF_UP);
            } else {
                log.warn("Employee Service maaş bilgisi boş veya 0 (employeeId={}, salary={})", employeeId, salary);
            }

            return Optional.of(new EmployeeInfo(employeeId, fullName, salary, hourlyCost));
        } catch (Exception e) {
            log.error("Employee Service çağrısı başarısız (employeeId={}, url={}): {}",
                    employeeId, url, e.getMessage());
            return Optional.empty();
        }
    }

    private static String asString(Object value) {
        return value == null ? "" : value.toString();
    }

    private static BigDecimal asBigDecimal(Object value) {
        if (value == null) return null;
        try {
            return new BigDecimal(value.toString());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    /**
     * Employee Service'ten alınan bilgileri taşıyan immutable DTO.
     */
    @Getter
    public static class EmployeeInfo {
        private final Long employeeId;
        private final String fullName;
        private final BigDecimal salary;
        private final BigDecimal hourlyCost;

        public EmployeeInfo(Long employeeId, String fullName, BigDecimal salary, BigDecimal hourlyCost) {
            this.employeeId = employeeId;
            this.fullName = fullName;
            this.salary = salary;
            this.hourlyCost = hourlyCost;
        }

        public boolean hasName() {
            return fullName != null && !fullName.isBlank();
        }

        public boolean hasHourlyCost() {
            return hourlyCost != null && hourlyCost.compareTo(BigDecimal.ZERO) > 0;
        }
    }
}
