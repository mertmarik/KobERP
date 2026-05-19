package com.koberp.user.service;

import com.koberp.user.dto.ProfileResponse;
import com.koberp.user.dto.UpdateProfileRequest;

public interface UserProfileService {
    ProfileResponse getProfile(String userId);
    ProfileResponse updateProfile(String userId, UpdateProfileRequest req);
}
