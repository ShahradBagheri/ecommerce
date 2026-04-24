package com.notshahrad.ecommerce.dto.auth;

public record LoginRequest(String username,
                           String password,
                           String deviceId,
                           String userAgent) {
}
