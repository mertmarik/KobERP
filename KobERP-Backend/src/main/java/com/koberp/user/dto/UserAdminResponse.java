package com.koberp.user.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class UserAdminResponse {
    private String userId;
    private String email;
    private String name;
    private String picture;
    private Boolean emailVerified;
    private String companyId;
    private List<String> roles;
    private String createdAt;
    private String lastLogin;
}
