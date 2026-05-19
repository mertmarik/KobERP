package com.koberp.user.client;

import com.koberp.common.config.Auth0Properties;
import com.koberp.common.exception.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatusCode;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import org.springframework.http.MediaType;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.reactive.function.BodyInserters;

import java.util.Objects;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;

@Component
@RequiredArgsConstructor
public class DefaultAuth0ManagementClient implements Auth0ManagementClient {

    private final WebClient webClient;
    private final Auth0Properties props;

    private final AtomicReference<TokenHolder> tokenRef = new AtomicReference<>();

    record TokenHolder(String accessToken, Instant expiresAt) {}

    private String getAccessToken() {
        TokenHolder th = tokenRef.get();
        Instant now = Instant.now().plusSeconds(30);
        if (th != null && th.expiresAt().isAfter(now)) {
            return th.accessToken();
        }

        // Anlamlı hata mesajları için önce null kontrolü
        String domain       = Objects.requireNonNull(props.getDomain(), "Missing config: auth0.domain");
        String audience     = Objects.requireNonNull(props.getAudience(), "Missing config: auth0.audience");
        String clientId     = Objects.requireNonNull(props.getClientId(), "Missing config: auth0.client-id");
        String clientSecret = Objects.requireNonNull(props.getClientSecret(), "Missing config: auth0.client-secret");

        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "client_credentials");
        form.add("client_id", clientId);
        form.add("client_secret", clientSecret);
        form.add("audience", audience);

        @SuppressWarnings("unchecked")
        Map<String, Object> resp = webClient.post()
                .uri("https://" + domain + "/oauth/token")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(BodyInserters.fromFormData(form))
                .retrieve()
                .onStatus(HttpStatusCode::isError, r -> r.bodyToMono(String.class)
                        .flatMap(msg -> Mono.error(new ApiException(r.statusCode().value(), "Auth0 token error: " + msg))))
                .bodyToMono(Map.class)
                .block();

        if (resp == null || !resp.containsKey("access_token")) {
            throw new ApiException(500, "Auth0 token response is empty or missing access_token");
        }

        String token = (String) resp.get("access_token");
        Number expiresIn = (Number) resp.getOrDefault("expires_in", 3600);
        tokenRef.set(new TokenHolder(token, Instant.now().plusSeconds(expiresIn.longValue())));
        return token;
    }

    @Override
    @SuppressWarnings("unchecked")
    public Map<String, Object> getUser(String userId) {
        return webClient.get()
                .uri("https://" + props.getDomain() + "/api/v2/users/{id}", userId)
                .headers(h -> h.setBearerAuth(getAccessToken()))
                .retrieve()
                .onStatus(HttpStatusCode::isError, r -> r.bodyToMono(String.class)
                        .flatMap(msg -> Mono.error(new ApiException(r.statusCode().value(), "Auth0 getUser error: " + msg))))
                .bodyToMono(Map.class)
                .block();
    }

    @Override
    @SuppressWarnings("unchecked")
    public Map<String, Object> patchUser(String userId, Map<String, Object> payload) {
        return webClient.patch()
                .uri("https://" + props.getDomain() + "/api/v2/users/{id}", userId)
                .headers(h -> h.setBearerAuth(getAccessToken()))
                .bodyValue(payload)
                .retrieve()
                .onStatus(HttpStatusCode::isError, r -> r.bodyToMono(String.class)
                        .flatMap(msg -> Mono.error(new ApiException(r.statusCode().value(), "Auth0 patchUser error: " + msg))))
                .bodyToMono(Map.class)
                .block();
    }

    @Override
    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> listAllUsers() {
        return webClient.get()
                .uri(u -> u.scheme("https").host(props.getDomain())
                        .path("/api/v2/users")
                        .queryParam("per_page", "100")
                        .queryParam("include_totals", "false")
                        .queryParam("fields", "user_id,email,name,picture,email_verified,app_metadata,created_at,last_login")
                        .build())
                .headers(h -> h.setBearerAuth(getAccessToken()))
                .retrieve()
                .onStatus(HttpStatusCode::isError, r -> r.bodyToMono(String.class)
                        .flatMap(msg -> Mono.error(new ApiException(r.statusCode().value(), "Auth0 listAllUsers error: " + msg))))
                .bodyToMono(List.class)
                .block();
    }

    @Override
    @SuppressWarnings("unchecked")
    public Map<String, Object> updateAppMetadata(String userId, Map<String, Object> appMetadata) {
        return webClient.patch()
                .uri("https://" + props.getDomain() + "/api/v2/users/{id}", userId)
                .headers(h -> h.setBearerAuth(getAccessToken()))
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(Map.of("app_metadata", appMetadata))
                .retrieve()
                .onStatus(HttpStatusCode::isError, r -> r.bodyToMono(String.class)
                        .flatMap(msg -> Mono.error(new ApiException(r.statusCode().value(), "Auth0 updateAppMetadata error: " + msg))))
                .bodyToMono(Map.class)
                .block();
    }

    @Override
    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> listUsersByCompany(String companyId) {
        String query = "app_metadata.companyId:\"" + companyId + "\"";
        return webClient.get()
                .uri(u -> u.scheme("https").host(props.getDomain())
                        .path("/api/v2/users")
                        .queryParam("q", query)
                        .queryParam("search_engine", "v3")
                        .queryParam("per_page", "100")
                        .build())
                .headers(h -> h.setBearerAuth(getAccessToken()))
                .retrieve()
                .onStatus(HttpStatusCode::isError, r -> r.bodyToMono(String.class)
                        .flatMap(msg -> Mono.error(new ApiException(r.statusCode().value(), "Auth0 listUsers error: " + msg))))
                .bodyToMono(List.class)
                .block();
    }

    @Override
    @SuppressWarnings("unchecked")
    public Map<String, Object> createUser(Map<String, Object> payload) {
        return webClient.post()
                .uri("https://" + props.getDomain() + "/api/v2/users")
                .headers(h -> h.setBearerAuth(getAccessToken()))
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(payload)
                .retrieve()
                .onStatus(HttpStatusCode::isError, r -> r.bodyToMono(String.class)
                        .flatMap(msg -> Mono.error(new ApiException(r.statusCode().value(), "Auth0 createUser error: " + msg))))
                .bodyToMono(Map.class)
                .block();
    }

    @Override
    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> getRoles() {
        return webClient.get()
                .uri("https://" + props.getDomain() + "/api/v2/roles?per_page=50")
                .headers(h -> h.setBearerAuth(getAccessToken()))
                .retrieve()
                .onStatus(HttpStatusCode::isError, r -> r.bodyToMono(String.class)
                        .flatMap(msg -> Mono.error(new ApiException(r.statusCode().value(), "Auth0 getRoles error: " + msg))))
                .bodyToMono(List.class)
                .block();
    }

    @Override
    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> getUserRoles(String userId) {
        return webClient.get()
                .uri("https://" + props.getDomain() + "/api/v2/users/{id}/roles", userId)
                .headers(h -> h.setBearerAuth(getAccessToken()))
                .retrieve()
                .onStatus(HttpStatusCode::isError, r -> r.bodyToMono(String.class)
                        .flatMap(msg -> Mono.error(new ApiException(r.statusCode().value(), "Auth0 getUserRoles error: " + msg))))
                .bodyToMono(List.class)
                .block();
    }

    @Override
    public void assignRoles(String userId, List<String> roleIds) {
        webClient.post()
                .uri("https://" + props.getDomain() + "/api/v2/users/{id}/roles", userId)
                .headers(h -> h.setBearerAuth(getAccessToken()))
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(Map.of("roles", roleIds))
                .retrieve()
                .onStatus(HttpStatusCode::isError, r -> r.bodyToMono(String.class)
                        .flatMap(msg -> Mono.error(new ApiException(r.statusCode().value(), "Auth0 assignRoles error: " + msg))))
                .toBodilessEntity()
                .block();
    }

    @Override
    public void removeRoles(String userId, List<String> roleIds) {
        webClient.method(org.springframework.http.HttpMethod.DELETE)
                .uri("https://" + props.getDomain() + "/api/v2/users/{id}/roles", userId)
                .headers(h -> h.setBearerAuth(getAccessToken()))
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(Map.of("roles", roleIds))
                .retrieve()
                .onStatus(HttpStatusCode::isError, r -> r.bodyToMono(String.class)
                        .flatMap(msg -> Mono.error(new ApiException(r.statusCode().value(), "Auth0 removeRoles error: " + msg))))
                .toBodilessEntity()
                .block();
    }

    @Override
    public void deleteUser(String userId) {
        webClient.delete()
                .uri("https://" + props.getDomain() + "/api/v2/users/{id}", userId)
                .headers(h -> h.setBearerAuth(getAccessToken()))
                .retrieve()
                .onStatus(HttpStatusCode::isError, r -> r.bodyToMono(String.class)
                        .flatMap(msg -> Mono.error(new ApiException(r.statusCode().value(), "Auth0 deleteUser error: " + msg))))
                .toBodilessEntity()
                .block();
    }
}
