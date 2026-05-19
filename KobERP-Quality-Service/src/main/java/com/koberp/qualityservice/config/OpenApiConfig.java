package com.koberp.qualityservice.config;

import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@SecurityScheme(
        name = "bearerAuth",
        type = SecuritySchemeType.HTTP,
        scheme = "bearer",
        bearerFormat = "JWT"
)
public class OpenApiConfig {

    @Bean
    public OpenAPI qualityServiceOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("KobERP Kalite Yönetim Sistemi API")
                        .description("QMS - Doküman Yönetimi ve DÖF (Düzenleyici ve Önleyici Faaliyetler) Modülü")
                        .version("1.0.0")
                );
    }
}
