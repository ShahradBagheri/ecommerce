package com.notshahrad.ecommerce.dto.auth;

import jakarta.validation.constraints.*;

public record SignupRequest(

        @Email
        @NotBlank
        String email,

        @NotBlank
        @Size(min = 3, max = 50)
        String username,

        @NotBlank
        @Size(min = 6, max = 50)
        String password,

        @NotBlank
        String phoneNumber,

        @NotBlank
        String address,

        @NotBlank
        String userAgent
) {}
