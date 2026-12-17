package com.notshahrad.ecommerce.dto.auth;

public record RefreshResponse(String accessToken, AuthUserResponse user) {
}
