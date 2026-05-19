package com.koberp.projectservice.config;

import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;

/**
 * Service-to-service HTTP çağrıları için RestTemplate yapılandırması.
 *
 * İki ayrı RestTemplate tanımlıdır:
 *  - "restTemplate" (@Primary): AI gibi uzun sürebilen çağrılar için esnek timeout.
 *  - "employeeRestTemplate": Employee Service gibi hızlı olması gereken iç servis
 *    çağrıları için sıkı timeout; böylece Employee Service erişilemezken istekler
 *    asılı kalmaz ve kullanıcı hızlı geri bildirim alır.
 */
@Configuration
public class RestClientConfig {

    @Bean
    @Primary
    public RestTemplate restTemplate(RestTemplateBuilder builder) {
        return builder
                .setConnectTimeout(Duration.ofSeconds(5))
                .setReadTimeout(Duration.ofSeconds(60))
                .build();
    }

    @Bean(name = "employeeRestTemplate")
    public RestTemplate employeeRestTemplate(RestTemplateBuilder builder) {
        return builder
                .setConnectTimeout(Duration.ofSeconds(3))
                .setReadTimeout(Duration.ofSeconds(5))
                .build();
    }
}
