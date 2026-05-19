package com.koberp.user.service;

import com.koberp.user.client.Auth0ManagementClient;
import com.koberp.user.dto.CreateUserRequest;
import com.koberp.user.dto.UserAdminResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AdminService {

    private static final String CONNECTION = "Username-Password-Authentication";

    private final Auth0ManagementClient auth0Client;

    /** Tüm kullanıcıları döner (şirketsizler dahil). Rolleri ayrı ayrı çeker. */
    public List<UserAdminResponse> listAllUsers() {
        List<Map<String, Object>> auth0Users = auth0Client.listAllUsers();
        if (auth0Users == null) return Collections.emptyList();

        return auth0Users.stream()
                .map(u -> {
                    String userId = (String) u.get("user_id");
                    List<String> roles = fetchRoleNames(userId);
                    return buildUserResponse(u, roles);
                })
                .collect(Collectors.toList());
    }

    /** Belirli şirketteki kullanıcıları döner (geriye dönük uyumluluk için). */
    public List<UserAdminResponse> listUsers(String companyId) {
        List<Map<String, Object>> auth0Users = auth0Client.listUsersByCompany(companyId);
        if (auth0Users == null) return Collections.emptyList();
        return auth0Users.stream()
                .map(u -> buildUserResponse(u, fetchRoleNames((String) u.get("user_id"))))
                .collect(Collectors.toList());
    }

    public UserAdminResponse createUser(CreateUserRequest request, String companyId) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("connection", CONNECTION);
        payload.put("email", request.getEmail());
        payload.put("given_name", request.getFirstName());
        payload.put("family_name", request.getLastName());
        payload.put("name", request.getFirstName() + " " + request.getLastName());
        payload.put("password", request.getPassword());
        payload.put("email_verified", false);
        payload.put("app_metadata", Map.of("companyId", companyId != null ? companyId : ""));

        Map<String, Object> created = auth0Client.createUser(payload);
        String userId = (String) created.get("user_id");

        List<String> roleNames = request.getRoles();
        if (roleNames != null && !roleNames.isEmpty()) {
            List<String> roleIds = resolveRoleIds(roleNames);
            if (!roleIds.isEmpty()) auth0Client.assignRoles(userId, roleIds);
        }

        return buildUserResponse(created, roleNames != null ? roleNames : Collections.emptyList());
    }

    public UserAdminResponse updateUserRoles(String userId, List<String> newRoleNames) {
        Map<String, Object> auth0User = auth0Client.getUser(userId);

        List<Map<String, Object>> currentRoles = auth0Client.getUserRoles(userId);
        if (currentRoles != null && !currentRoles.isEmpty()) {
            List<String> currentRoleIds = currentRoles.stream()
                    .map(r -> (String) r.get("id")).collect(Collectors.toList());
            auth0Client.removeRoles(userId, currentRoleIds);
        }

        if (newRoleNames != null && !newRoleNames.isEmpty()) {
            List<String> newRoleIds = resolveRoleIds(newRoleNames);
            if (!newRoleIds.isEmpty()) auth0Client.assignRoles(userId, newRoleIds);
        }

        return buildUserResponse(auth0User, newRoleNames != null ? newRoleNames : Collections.emptyList());
    }

    public UserAdminResponse updateUserCompany(String userId, String companyId) {
        Map<String, Object> updated = auth0Client.updateAppMetadata(userId, Map.of("companyId", companyId != null ? companyId : ""));
        List<String> roles = fetchRoleNames(userId);
        return buildUserResponse(updated, roles);
    }

    public void deleteUser(String userId) {
        auth0Client.deleteUser(userId);
        log.info("Deleted user {}", userId);
    }

    public List<Map<String, Object>> getAvailableRoles() {
        return auth0Client.getRoles();
    }

    private List<String> fetchRoleNames(String userId) {
        try {
            List<Map<String, Object>> roles = auth0Client.getUserRoles(userId);
            if (roles == null) return Collections.emptyList();
            return roles.stream().map(r -> (String) r.get("name")).collect(Collectors.toList());
        } catch (Exception e) {
            log.warn("Could not fetch roles for user {}: {}", userId, e.getMessage());
            return Collections.emptyList();
        }
    }

    private List<String> resolveRoleIds(List<String> roleNames) {
        List<Map<String, Object>> allRoles = auth0Client.getRoles();
        if (allRoles == null) return Collections.emptyList();
        return allRoles.stream()
                .filter(r -> roleNames.contains((String) r.get("name")))
                .map(r -> (String) r.get("id"))
                .collect(Collectors.toList());
    }

    @SuppressWarnings("unchecked")
    private UserAdminResponse buildUserResponse(Map<String, Object> auth0User, List<String> roles) {
        Map<String, Object> appMeta = (Map<String, Object>) auth0User.getOrDefault("app_metadata", Map.of());
        String companyId = appMeta != null ? (String) appMeta.get("companyId") : null;
        if (companyId != null && companyId.isBlank()) companyId = null;

        return UserAdminResponse.builder()
                .userId((String) auth0User.get("user_id"))
                .email((String) auth0User.get("email"))
                .name((String) auth0User.get("name"))
                .picture((String) auth0User.get("picture"))
                .emailVerified((Boolean) auth0User.get("email_verified"))
                .companyId(companyId)
                .roles(roles)
                .createdAt((String) auth0User.get("created_at"))
                .lastLogin((String) auth0User.get("last_login"))
                .build();
    }
}
