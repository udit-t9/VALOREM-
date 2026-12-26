package com.propshare.backend.dto;

import com.propshare.backend.entity.Role;

public record AuthResponse(
        String token,
        Long userId,
        String fullName,
        String email,
        Role role
) {}