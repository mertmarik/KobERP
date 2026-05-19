package com.koberp.user.service;

import com.koberp.user.client.Auth0ManagementClient;
import com.koberp.user.dto.ProfileResponse;
import com.koberp.user.dto.UpdateProfileRequest;
import com.koberp.user.mapper.ProfileMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
@RequiredArgsConstructor
public class UserProfileServiceImpl implements UserProfileService {

    private final Auth0ManagementClient auth0Client;

    @Override
    public ProfileResponse getProfile(String userId) {
        Map<String, Object> user = auth0Client.getUser(userId);
        return ProfileMapper.toProfileResponse(user);
    }

    @Override
    public ProfileResponse updateProfile(String userId, UpdateProfileRequest req) {
        // Önce mevcut kullanıcıyı al (connection tipini belirlemek için)
        Map<String, Object> currentUser = auth0Client.getUser(userId);
        
        Map<String, Object> payload = ProfileMapper.toAuth0Patch(req, currentUser);
        if (payload.isEmpty()) {
            // değişen yoksa mevcut profili döndür
            return ProfileMapper.toProfileResponse(currentUser);
        }
        Map<String, Object> updated = auth0Client.patchUser(userId, payload);
        return ProfileMapper.toProfileResponse(updated);
    }
}
