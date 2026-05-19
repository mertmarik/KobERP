package com.koberp.fleet.config;

import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@SecurityScheme(
    name = "bearer-jwt",
    type = SecuritySchemeType.HTTP,
    scheme = "bearer",
    bearerFormat = "JWT"
)
public class OpenApiConfig {

    @Bean
    public OpenAPI fleetServiceOpenAPI() {
        return new OpenAPI()
            .info(new Info()
                .title("KobERP Fleet Service API")
                .description("Filo ve Lojistik Yönetimi — Araç kartları, bakım/sigorta uyarıları, yakıt tüketim analizi")
                .version("1.0.0"));
    }
}
