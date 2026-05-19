package com.koberp.gateway.filter;

import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

/**
 * Gateway seviyesinde JWT doğrulama yapıldıktan sonra iç servislere
 * kullanıcı kimliğini güvenilir header'larla iletir.
 *
 * İç servisler bu header'lara güvenebilir — kendi token doğrulamaları
 * zaman içinde kaldırılabilir.
 */
@Component
public class AuthPropagationFilter implements GlobalFilter, Ordered {

    private static final String COMPANY_ID_CLAIM = "https://koberp.com/companyId";
    private static final String ROLES_CLAIM      = "https://koberp.com/roles";

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        return ReactiveSecurityContextHolder.getContext()
                .flatMap(ctx -> {
                    if (ctx.getAuthentication() instanceof JwtAuthenticationToken jwtAuth) {
                        Jwt jwt = jwtAuth.getToken();
                        String sub = jwt.getSubject();
                        String rawToken = jwt.getTokenValue();

                        // Extract company id from JWT custom claim
                        String companyId = jwt.getClaimAsString(COMPANY_ID_CLAIM);

                        // Extract roles list and convert to comma-separated string
                        java.util.List<String> rolesList = jwt.getClaimAsStringList(ROLES_CLAIM);
                        String rolesHeader = (rolesList != null && !rolesList.isEmpty())
                                ? String.join(",", rolesList)
                                : "";

                        ServerHttpRequest.Builder builder = exchange.getRequest().mutate()
                                .header("X-Auth-User-Id", sub)
                                .header("Authorization", "Bearer " + rawToken)
                                .header("X-User-Roles", rolesHeader);

                        if (companyId != null && !companyId.isBlank()) {
                            builder.header("X-Company-Id", companyId);
                        }

                        return chain.filter(exchange.mutate().request(builder.build()).build());
                    }
                    return chain.filter(exchange);
                })
                .switchIfEmpty(chain.filter(exchange));
    }

    @Override
    public int getOrder() {
        // Security filter'larından sonra çalışsın
        return -1;
    }
}
