package com.koberp.user.mapper;

import com.koberp.user.dto.ProfileResponse;
import com.koberp.user.dto.UpdateProfileRequest;

import java.util.HashMap;
import java.util.Map;

public class ProfileMapper {

    private ProfileMapper() {
    }

    @SuppressWarnings("unchecked")
    public static ProfileResponse toProfileResponse(Map<String, Object> user) {
        if (user == null)
            return null;

        Map<String, Object> userMeta = (Map<String, Object>) user.getOrDefault("user_metadata", Map.of());
        boolean isSocialConnection = isSocialConnection(user);

        String givenName;
        String familyName;
        String username;
        String picture;

        if (isSocialConnection) {
            // Social connection: önce user_metadata'dan oku, yoksa root'tan al
            givenName = (String) userMeta.getOrDefault("givenName", user.get("given_name"));
            familyName = (String) userMeta.getOrDefault("familyName", user.get("family_name"));
            username = (String) userMeta.getOrDefault("username", user.get("nickname"));
            picture = (String) userMeta.getOrDefault("picture", user.get("picture"));
        } else {
            // Database connection: root-level değerleri kullan
            givenName = (String) user.get("given_name");
            familyName = (String) user.get("family_name");
            username = (String) user.get("nickname");
            picture = (String) user.get("picture");
        }

        return ProfileResponse.builder()
                .userId((String) user.get("user_id"))
                .email((String) user.get("email"))
                .username(username)
                .givenName(givenName)
                .familyName(familyName)
                .picture(picture)
                .userMetadata(userMeta)
                .build();
    }

    /**
     * Auth0 PATCH payload üretir. Sadece non-null alanlar eklenir.
     * - Social connections (Google, Facebook, etc.) için sadece user_metadata güncellenebilir
     * - Database connections için root-level alanlar (nickname, email, given_name, etc.) güncellenebilir
     */
    public static Map<String, Object> toAuth0Patch(UpdateProfileRequest req, Map<String, Object> currentUser) {
        Map<String, Object> patch = new HashMap<>();
        boolean isSocialConnection = isSocialConnection(currentUser);

        if (!isSocialConnection) {
            // Database connection: root-level alanları güncelle
            if (req.getUsername() != null)
                patch.put("nickname", req.getUsername());
            if (req.getEmail() != null)
                patch.put("email", req.getEmail());
            if (req.getGivenName() != null)
                patch.put("given_name", req.getGivenName());
            if (req.getFamilyName() != null)
                patch.put("family_name", req.getFamilyName());
            if (req.getPicture() != null)
                patch.put("picture", req.getPicture());

            // given/family'den 'name' üret
            if (req.getGivenName() != null || req.getFamilyName() != null) {
                String full = concatName(req.getGivenName(), req.getFamilyName());
                if (hasText(full)) {
                    patch.put("name", full);
                }
            }
        }

        // userMetadata her zaman güncellenebilir (social ve database için)
        Map<String, Object> userMeta = new HashMap<>();
        
        // Social connection için: display bilgilerini user_metadata'ya ekle
        if (isSocialConnection) {
            if (req.getUsername() != null)
                userMeta.put("username", req.getUsername());
            if (req.getGivenName() != null)
                userMeta.put("givenName", req.getGivenName());
            if (req.getFamilyName() != null)
                userMeta.put("familyName", req.getFamilyName());
            if (req.getPicture() != null)
                userMeta.put("picture", req.getPicture());
        }
        
        if (req.getUserMetadata() != null) {
            String phoneNumber = req.getUserMetadata().getPhoneNumber();
            String userTitle = req.getUserMetadata().getUserTitle();
            String location = req.getUserMetadata().getLocation();
            String department = req.getUserMetadata().getDepartment();
            String aboutMe = req.getUserMetadata().getAboutMe();
            
            if (phoneNumber != null) {
                userMeta.put("phoneNumber", phoneNumber);
            }
            if (userTitle != null) {
                userMeta.put("userTitle", userTitle);
            }
            if (location != null) {
                userMeta.put("location", location);
            }
            if (department != null) {
                userMeta.put("department", department);
            }
            if (aboutMe != null) {
                userMeta.put("aboutMe", aboutMe);
            }
        }
        
        if (!userMeta.isEmpty()) {
            patch.put("user_metadata", userMeta);
        }

        return patch;
    }

    private static boolean isSocialConnection(Map<String, Object> user) {
        if (user == null) return false;
        String userId = (String) user.get("user_id");
        if (userId == null) return false;
        // Social connections: google-oauth2|, facebook|, twitter|, github|, etc.
        return userId.contains("google-oauth2|") || 
               userId.contains("facebook|") ||
               userId.contains("twitter|") ||
               userId.contains("github|") ||
               userId.contains("linkedin|") ||
               userId.contains("apple|");
    }

    private static String concatName(String given, String family) {
        StringBuilder sb = new StringBuilder();
        if (hasText(given))
            sb.append(given.trim());
        if (hasText(family)) {
            if (sb.length() > 0)
                sb.append(' ');
            sb.append(family.trim());
        }
        return sb.toString();
    }

    private static boolean hasText(String s) {
        return s != null && !s.trim().isEmpty();
    }
}
