package com.notshahrad.ecommerce.dto.user;

public record UpdateUserProfileRequest(
        String username,
        String email,
        String phoneNumber,
        String address
) {
}
