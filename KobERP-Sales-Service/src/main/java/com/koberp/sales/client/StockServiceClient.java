package com.koberp.sales.client;

import com.koberp.sales.exception.InsufficientStockException;
import com.koberp.sales.exception.ResourceNotFoundException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.http.client.HttpComponentsClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.util.Map;

@Component
@Slf4j
public class StockServiceClient {

    private final RestTemplate restTemplate;

    @Value("${services.stock.url}")
    private String stockServiceUrl;

    public StockServiceClient() {
        HttpComponentsClientHttpRequestFactory factory = new HttpComponentsClientHttpRequestFactory();
        factory.setConnectTimeout(5000);
        this.restTemplate = new RestTemplate(factory);
    }

    @SuppressWarnings("unchecked")
    public int getQuantity(Long stockId, String bearerToken, String companyId) {
        try {
            ResponseEntity<Map> response = restTemplate.exchange(
                    stockServiceUrl + "/stock-items/" + stockId,
                    HttpMethod.GET,
                    new HttpEntity<>(authHeaders(bearerToken, companyId)),
                    Map.class);
            if (response.getBody() == null) {
                throw new ResourceNotFoundException("Stock item not found with id: " + stockId);
            }
            Object qty = response.getBody().get("quantity");
            if (qty == null) {
                throw new ResourceNotFoundException("Stock quantity not available for id: " + stockId);
            }
            return ((Number) qty).intValue();
        } catch (HttpClientErrorException.NotFound e) {
            throw new ResourceNotFoundException("Stock item not found with id: " + stockId);
        }
    }

    public void decrease(Long stockId, int quantity, String saleRef, String bearerToken, String companyId) {
        Map<String, Object> body = Map.of(
                "quantity", BigDecimal.valueOf(quantity),
                "documentNo", saleRef,
                "description", "Satış için stok çıkışı: " + saleRef
        );
        try {
            restTemplate.exchange(
                    stockServiceUrl + "/stock-items/" + stockId + "/decrease",
                    HttpMethod.PATCH,
                    new HttpEntity<>(body, authHeaders(bearerToken, companyId)),
                    Object.class);
            log.info("Stock decreased: stockId={}, qty={}, ref={}", stockId, quantity, saleRef);
        } catch (HttpClientErrorException e) {
            log.error("Stock decrease failed for item {}: {}", stockId, e.getResponseBodyAsString());
            throw new InsufficientStockException("Stok düşme hatası: " + e.getMessage());
        }
    }

    public void increase(Long stockId, int quantity, String saleRef, String bearerToken, String companyId) {
        Map<String, Object> body = Map.of(
                "quantity", BigDecimal.valueOf(quantity),
                "documentNo", saleRef,
                "description", "Sat\u0131\u015f iptali stok iadesi: " + saleRef
        );
        try {
            restTemplate.exchange(
                    stockServiceUrl + "/stock-items/" + stockId + "/increase",
                    HttpMethod.PATCH,
                    new HttpEntity<>(body, authHeaders(bearerToken, companyId)),
                    Object.class);
            log.info("Stock increased: stockId={}, qty={}, ref={}", stockId, quantity, saleRef);
        } catch (Exception e) {
            log.error("Stock increase failed for item {}: {}", stockId, e.getMessage());
        }
    }

    private HttpHeaders authHeaders(String bearerToken, String companyId) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        if (bearerToken != null) {
            headers.set("Authorization", bearerToken);
        }
        if (companyId != null && !companyId.isBlank()) {
            headers.set("X-Company-Id", companyId);
        }
        return headers;
    }
}
