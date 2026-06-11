package com.notshahrad.ecommerce.dto.auth;

public record AuthResponse(String accessToken,
                           String refreshToken,
                           AuthUserResponse user) {
}
