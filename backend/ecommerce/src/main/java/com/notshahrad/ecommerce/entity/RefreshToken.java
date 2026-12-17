package com.notshahrad.ecommerce.entity;

import jakarta.persistence.*;
import com.notshahrad.ecommerce.enums.Role;
import lombok.Data;

import java.time.Instant;

@Entity
@Data
public class RefreshToken {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String token;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(nullable = false)
    private Instant expiryDate;

    private boolean revoked;

    @Enumerated(EnumType.STRING)
    private Role sessionRole;

    @Column(nullable = false)
    private String deviceId;

    private String userAgent;
}
