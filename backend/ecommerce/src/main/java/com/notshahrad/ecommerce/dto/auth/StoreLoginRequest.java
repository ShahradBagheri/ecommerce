package com.notshahrad.ecommerce.dto.auth;

import jakarta.validation.constraints.NotBlank;

public record StoreLoginRequest(
        @NotBlank
        String identifier,

        @NotBlank
        String password,

        String deviceId,
        String userAgent
) {
}
