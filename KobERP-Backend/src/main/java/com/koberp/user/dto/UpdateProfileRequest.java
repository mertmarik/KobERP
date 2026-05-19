package com.koberp.user.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * Tüm alanlar nullable. Gönderilen (non-null) alanlar güncellenir.
 */
@Data
@JsonInclude(JsonInclude.Include.NON_NULL)
public class UpdateProfileRequest {

    @Size(min = 3, max = 32)
    private String username; // Auth0 nickname

    @Email
    private String email;

    @Size(min = 1, max = 50)
    private String givenName;

    @Size(min = 1, max = 50)
    private String familyName;

    private String picture;

    private UserMetadata userMetadata;

    @Data
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public static class UserMetadata {

        @Size(min = 3, max = 32)
        private String phoneNumber;

        @Size(min = 1, max = 50)
        private String userTitle;

        @Size(max = 100)
        private String location;

        @Size(max = 100)
        private String department;

        @Size(max = 500)
        private String aboutMe;
    }
}
