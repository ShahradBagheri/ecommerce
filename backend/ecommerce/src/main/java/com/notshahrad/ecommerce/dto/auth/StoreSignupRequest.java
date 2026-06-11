package com.notshahrad.ecommerce.dto.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record StoreSignupRequest(
        @NotBlank
        String phoneNumber,

        @NotBlank
        @Size(min = 6, max = 50)
        String password,

        @Email
        String email,

        String address,

        @NotBlank
        String userAgent
) {
}
