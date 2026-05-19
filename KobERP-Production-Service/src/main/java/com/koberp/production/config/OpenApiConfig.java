package com.koberp.production.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Contact;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.info.License;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import io.swagger.v3.oas.annotations.servers.Server;
import org.springframework.context.annotation.Configuration;

@Configuration
@OpenAPIDefinition(
    info = @Info(
        title = "KobERP Production Service API",
        version = "1.0.0",
        description = "Production/Manufacturing Management REST API with Auth0 authentication",
        contact = @Contact(
            name = "KobERP Team",
            email = "support@koberp.com"
        ),
        license = @License(
            name = "Proprietary",
            url = "https://koberp.com/license"
        )
    ),
    servers = {
        @Server(
            url = "http://localhost:8089/api",
            description = "Local Development Server"
        ),
        @Server(
            url = "https://api.koberp.com",
            description = "Production Server"
        )
    },
    security = @SecurityRequirement(name = "bearerAuth")
)
@SecurityScheme(
    name = "bearerAuth",
    type = SecuritySchemeType.HTTP,
    scheme = "bearer",
    bearerFormat = "JWT",
    description = "JWT token from Auth0. Format: Bearer {token}"
)
public class OpenApiConfig {
}
