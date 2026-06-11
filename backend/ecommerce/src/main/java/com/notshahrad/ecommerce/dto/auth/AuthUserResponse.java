package com.notshahrad.ecommerce.dto.auth;

public record AuthUserResponse(Long id,
                               String username,
                               String email,
                               String phoneNumber) {
}
