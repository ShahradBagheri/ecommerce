package com.notshahrad.ecommerce.dto.user;

public record UserProfileResponse(
        Long id,
        String username,
        String email,
        String phoneNumber,
        String address
) {
}
