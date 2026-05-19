package com.koberp.common.util;

import com.auth0.jwt.JWT;
import com.auth0.jwt.interfaces.DecodedJWT;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Component
public class JwtUtil {

    /**
     * Get the current authenticated user's ID from JWT token
     */
    public String getCurrentUserId() {
        return getAuthentication()
                .map(auth -> {
                    if (auth.getPrincipal() instanceof Jwt jwt) {
                        return jwt.getSubject();
                    }
                    return null;
                })
                .orElse(null);
    }

    /**
     * Get the current authenticated user's email from JWT token
     */
    public String getCurrentUserEmail() {
        return getAuthentication()
                .map(auth -> {
                    if (auth.getPrincipal() instanceof Jwt jwt) {
                        return jwt.getClaimAsString("email");
                    }
                    return null;
                })
                .orElse(null);
    }

    /**
     * Get a specific claim from the current JWT token
     */
    public String getClaim(String claimName) {
        return getAuthentication()
                .map(auth -> {
                    if (auth.getPrincipal() instanceof Jwt jwt) {
                        return jwt.getClaimAsString(claimName);
                    }
                    return null;
                })
                .orElse(null);
    }

    /**
     * Get the current JWT authentication
     */
    public Optional<Authentication> getAuthentication() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication instanceof JwtAuthenticationToken) {
            return Optional.of(authentication);
        }
        return Optional.empty();
    }

    /**
     * Decode a JWT token string
     */
    public DecodedJWT decodeToken(String token) {
        return JWT.decode(token);
    }

    /**
     * Extract the bearer token from authorization header
     */
    public String extractToken(String authorizationHeader) {
        if (authorizationHeader != null && authorizationHeader.startsWith("Bearer ")) {
            return authorizationHeader.substring(7);
        }
        return null;
    }

    /**
     * Check if the current user is authenticated
     */
    public boolean isAuthenticated() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null && authentication.isAuthenticated()
                && !(authentication.getPrincipal() instanceof String && authentication.getPrincipal().equals("anonymousUser"));
    }
}
