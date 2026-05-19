package com.koberp.common.config;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;
import org.springframework.validation.annotation.Validated;

@Data
@Component
@Validated
@ConfigurationProperties(prefix = "auth0")
public class Auth0Properties {
    @NotBlank private String domain;
    @NotBlank private String audience;
    @NotBlank private String clientId;
    @NotBlank private String clientSecret;
}