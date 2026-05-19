package com.koberp.user.controller;

import com.koberp.common.exception.ApiException;
import com.koberp.user.dto.ProfileResponse;
import com.koberp.user.dto.UpdateProfileRequest;
import com.koberp.user.service.UserProfileService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/user")
@RequiredArgsConstructor
@Tag(name = "user")
public class UserProfileController {

    private final UserProfileService service;

    @GetMapping(produces = "application/json")
    @Operation(operationId = "user_get", summary = "Get current user's profile")
    public ResponseEntity<ProfileResponse> get(@AuthenticationPrincipal Jwt jwt) {
        validateUserToken(jwt);
        return ResponseEntity.ok(service.getProfile(jwt.getSubject()));
    }

    @PatchMapping(consumes = "application/json", produces = "application/json")
    @Operation(operationId = "user_patch", summary = "Partially update current user's profile")
    public ResponseEntity<ProfileResponse> patch(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody UpdateProfileRequest req) {
        validateUserToken(jwt);
        return ResponseEntity.ok(service.updateProfile(jwt.getSubject(), req));
    }

    private void validateUserToken(Jwt jwt) {
        String subject = jwt.getSubject();
        if (subject == null || subject.endsWith("@clients")) {
            throw new ApiException(
                403,
                "This endpoint requires user authentication. Client credentials tokens are not supported."
            );
        }
    }
}
