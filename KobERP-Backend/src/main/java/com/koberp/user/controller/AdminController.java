package com.koberp.user.controller;

import com.koberp.common.exception.ApiException;
import com.koberp.user.dto.CreateUserRequest;
import com.koberp.user.dto.UpdateUserRolesRequest;
import com.koberp.user.dto.UserAdminResponse;
import com.koberp.user.service.AdminService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/admin")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Admin", description = "Yerel admin kullanıcı yönetimi")
public class AdminController {

    @Value("${admin.secret-key:koberp-admin-2024}")
    private String adminSecretKey;

    private final AdminService adminService;

    @GetMapping("/users")
    @Operation(summary = "Tüm kullanıcıları listele (şirketsizler dahil)")
    public ResponseEntity<List<UserAdminResponse>> listAllUsers(
            @RequestHeader(value = "X-Admin-Key", required = false) String adminKey) {
        requireAdminKey(adminKey);
        return ResponseEntity.ok(adminService.listAllUsers());
    }

    @PostMapping("/users")
    @Operation(summary = "Yeni kullanıcı oluştur")
    public ResponseEntity<UserAdminResponse> createUser(
            @Valid @RequestBody CreateUserRequest request,
            @RequestHeader(value = "X-Admin-Key", required = false) String adminKey,
            @RequestParam(value = "companyId", required = false) String companyId) {
        requireAdminKey(adminKey);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(adminService.createUser(request, companyId));
    }

    @PatchMapping("/users/{userId}/roles")
    @Operation(summary = "Kullanıcı rollerini güncelle")
    public ResponseEntity<UserAdminResponse> updateUserRoles(
            @PathVariable String userId,
            @Valid @RequestBody UpdateUserRolesRequest request,
            @RequestHeader(value = "X-Admin-Key", required = false) String adminKey) {
        requireAdminKey(adminKey);
        return ResponseEntity.ok(adminService.updateUserRoles(userId, request.getRoles()));
    }

    @PatchMapping("/users/{userId}/company")
    @Operation(summary = "Kullanıcının şirketini güncelle")
    public ResponseEntity<UserAdminResponse> updateUserCompany(
            @PathVariable String userId,
            @RequestBody Map<String, String> body,
            @RequestHeader(value = "X-Admin-Key", required = false) String adminKey) {
        requireAdminKey(adminKey);
        String companyId = body.get("companyId");
        return ResponseEntity.ok(adminService.updateUserCompany(userId, companyId));
    }

    @DeleteMapping("/users/{userId}")
    @Operation(summary = "Kullanıcıyı sil")
    public ResponseEntity<Void> deleteUser(
            @PathVariable String userId,
            @RequestHeader(value = "X-Admin-Key", required = false) String adminKey) {
        requireAdminKey(adminKey);
        adminService.deleteUser(userId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/roles")
    @Operation(summary = "Mevcut rolleri listele")
    public ResponseEntity<List<Map<String, Object>>> getRoles(
            @RequestHeader(value = "X-Admin-Key", required = false) String adminKey) {
        requireAdminKey(adminKey);
        return ResponseEntity.ok(adminService.getAvailableRoles());
    }

    private void requireAdminKey(String adminKey) {
        if (adminKey == null || !adminKey.equals(adminSecretKey)) {
            throw new ApiException(403, "Geçersiz admin anahtarı");
        }
    }
}
