package com.koberp.projectservice.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Contact;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import io.swagger.v3.oas.annotations.servers.Server;
import org.springframework.context.annotation.Configuration;

@Configuration
@OpenAPIDefinition(
    info = @Info(
        title = "KobERP Project & Timesheet API",
        version = "1.0.0",
        description = "Project, Timesheet & Profitability Management REST API",
        contact = @Contact(
            name = "KobERP Team",
            email = "support@koberp.com"
        )
    ),
    servers = {
        @Server(url = "http://localhost:8092/api", description = "Local Development Server")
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
