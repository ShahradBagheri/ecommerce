package com.notshahrad.ecommerce.dto.admin;

import com.notshahrad.ecommerce.entity.User;

public record CustomerContact(String username, String phoneNumber) {
    public static CustomerContact from(User user) {
        return user == null ? null : new CustomerContact(user.getUsername(), user.getPhoneNumber());
    }
}
