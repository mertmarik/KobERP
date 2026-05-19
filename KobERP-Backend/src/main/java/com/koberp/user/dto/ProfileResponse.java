package com.koberp.user.dto;


import lombok.Builder;
import lombok.Value;


import java.time.LocalDateTime;
import java.util.Map;


@Builder
@Value
public class ProfileResponse {

    private String userId;
    private String email;
    private String givenName;
    private String username;
    private String familyName;
    private String nickname;
    private String picture;
    private Boolean emailVerified;
    private Boolean phoneVerified;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime lastLogin;
    private Map<String, Object> userMetadata;

    @Value
    @Builder
    public static class UserMetadata{
        String phoneNumber;
        String userTitle;
    }
}
