package com.koberp.user.client;
import java.util.List;
import java.util.Map;

public interface Auth0ManagementClient {
    Map<String, Object> getUser(String userId);
    Map<String, Object> patchUser(String userId, Map<String, Object> payload);
    List<Map<String, Object>> listUsersByCompany(String companyId);
    List<Map<String, Object>> listAllUsers();
    Map<String, Object> createUser(Map<String, Object> payload);
    List<Map<String, Object>> getRoles();
    List<Map<String, Object>> getUserRoles(String userId);
    void assignRoles(String userId, List<String> roleIds);
    void removeRoles(String userId, List<String> roleIds);
    void deleteUser(String userId);
    Map<String, Object> updateAppMetadata(String userId, Map<String, Object> appMetadata);
}
