package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.entity.RefreshToken;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.enums.Role;
import com.notshahrad.ecommerce.repository.RefreshTokenRepository;
import com.notshahrad.ecommerce.service.RefreshTokenService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;
import java.util.UUID;

@Service
public class RefreshTokenServiceImpl implements RefreshTokenService {

    private final RefreshTokenRepository repository;
    private final SecureRandom secureRandom = new SecureRandom();
    private final long refreshTokenDuration;

    public RefreshTokenServiceImpl(RefreshTokenRepository repository,
                                   @Value("${jwt.refresh.expiration}") long refreshTokenDuration) {
        this.repository = repository;
        this.refreshTokenDuration = refreshTokenDuration;
    }

    @Override
    public IssuedSession createSession(User user, Role sessionRole, String deviceId, String userAgent) {
        if (!user.getRole().permitsSession(sessionRole)) {
            throw new BadCredentialsException("Invalid session role");
        }
        byte[] secret = new byte[32];
        secureRandom.nextBytes(secret);
        String credential = Base64.getUrlEncoder().withoutPadding().encodeToString(secret);

        RefreshToken session = new RefreshToken();
        session.setUser(user);
        session.setSessionRole(sessionRole);
        session.setToken(digest(credential));
        session.setExpiryDate(Instant.now().plusMillis(refreshTokenDuration));
        session.setDeviceId(deviceId == null || deviceId.isBlank() ? UUID.randomUUID().toString() : deviceId);
        session.setUserAgent(userAgent);
        return new IssuedSession(repository.save(session), credential);
    }

    @Override
    public RefreshToken requireActiveSession(String credential, Role role) {
        if (credential == null || credential.isBlank()) {
            throw new BadCredentialsException("Missing session cookie");
        }
        return repository.findByTokenAndSessionRoleAndRevokedFalseAndExpiryDateAfter(digest(credential), role, Instant.now())
                .filter(session -> session.getUser().getRole().permitsSession(role))
                .orElseThrow(() -> new BadCredentialsException("Session expired or invalid"));
    }

    @Override
    public Optional<Role> activeRole(long id, String username) {
        return repository.findActiveSession(id, username, Instant.now())
                .filter(session -> session.getUser().getRole().permitsSession(session.getSessionRole()))
                .map(RefreshToken::getSessionRole);
    }

    @Override
    @Transactional
    public void revokeSession(String credential, Role role) {
        if (credential != null && !credential.isBlank()) {
            repository.revokeSession(digest(credential), role);
        }
    }

    @Override
    @Transactional
    public void revokeAccessSession(long id, String username, Role role) {
        repository.revokeAccessSession(id, username, role);
    }

    @Override
    @Transactional
    public void revokeDevice(String username, String deviceId, Role role) {
        repository.revokeDevice(username, deviceId, role);
    }

    private static String digest(String credential) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(credential.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(hash);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }
}
