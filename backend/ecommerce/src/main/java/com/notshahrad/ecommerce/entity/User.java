package com.notshahrad.ecommerce.entity;

import com.notshahrad.ecommerce.base.BaseEntity;
import com.notshahrad.ecommerce.enums.Role;
import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import lombok.Data;
import lombok.EqualsAndHashCode;

@EqualsAndHashCode(callSuper = true)
@Entity
@Data
@Table(name = "users", uniqueConstraints = {
        @UniqueConstraint(name = "uk_users_username", columnNames = "username"),
        @UniqueConstraint(name = "uk_users_email", columnNames = "email"),
        @UniqueConstraint(name = "uk_users_phone", columnNames = "phone_number")
})
public class User extends BaseEntity {

    @Email
    private String email;

    @NotBlank
    @Size(min = 3, max = 50)
    private String username;

    @Column(nullable = false)
    private String password;

    @NotBlank
    private String phoneNumber;

    private String address;

    @Enumerated(EnumType.STRING)
    private Role role;

    @PrePersist
    @PreUpdate
    void normalizeIdentifiers() {
        if (username != null) username = username.trim();
        email = normalizeEmail(email);
        phoneNumber = normalizePhone(phoneNumber);
    }

    public static String normalizeEmail(String value) {
        return value == null || value.isBlank() ? null : value.trim().toLowerCase(java.util.Locale.ROOT);
    }

    public static String normalizePhone(String value) {
        return value == null ? null : value.trim().replace(" ", "").replace("-", "").replace("(", "").replace(")", "");
    }

}
