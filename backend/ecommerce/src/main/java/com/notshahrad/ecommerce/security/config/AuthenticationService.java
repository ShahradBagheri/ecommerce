package com.notshahrad.ecommerce.security.config;

import com.notshahrad.ecommerce.dto.auth.*;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.enums.Role;
import com.notshahrad.ecommerce.security.jwt.JwtService;
import com.notshahrad.ecommerce.service.RefreshTokenService;
import com.notshahrad.ecommerce.service.UserService;
import io.jsonwebtoken.JwtException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Objects;

@Service
public class AuthenticationService {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;
    private final UserService userService;
    private final SecurityConfig securityConfig;

    public AuthenticationService(AuthenticationManager authenticationManager,
                                 JwtService jwtService,
                                 UserService userService,
                                 RefreshTokenService refreshTokenService,
                                 SecurityConfig securityConfig) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
        this.userService = userService;
        this.securityConfig = securityConfig;
    }

    public AuthResponse login(LoginRequest request) {
        User user = authenticate(request.username(), request.password(), Role.ADMIN);
        return startSession(user, Role.ADMIN, request.deviceId(), request.userAgent());
    }

    public RefreshResponse refreshToken(String credential, Role role) {
        var session = refreshTokenService.requireActiveSession(credential, role);
        return new RefreshResponse(jwtService.generateAccessToken(session), toAuthUserResponse(session.getUser()));
    }

    @Transactional
    public void logout(String credential, Role role, String authorization) {
        refreshTokenService.revokeSession(credential, role);
        if (authorization != null && authorization.startsWith("Bearer ")) {
            JwtService.AccessToken access;
            try {
                access = jwtService.readAccessToken(authorization.substring(7));
            } catch (JwtException | IllegalArgumentException ignored) {
                return;
            }
            refreshTokenService.revokeAccessSession(access.sessionId(), access.username(), role);
        }
    }

    public void logoutDevice(String username, String deviceId, Role role) {
        refreshTokenService.revokeDevice(username, deviceId, role);
    }

    @Transactional
    public AuthResponse signup(SignupRequest request) {

        if (userService.existsByUsername(request.username())) {
            throw new IllegalArgumentException("Username already taken");
        }

        if (userService.existsByEmail(request.email())) {
            throw new IllegalArgumentException("Email already registered");
        }

        User user = new User();

        user.setEmail(request.email());
        user.setUsername(request.username());
        user.setPassword(securityConfig.passwordEncoder().encode(request.password()));
        user.setPhoneNumber(request.phoneNumber());
        user.setAddress(request.address());

        user.setRole(Role.USER);

        userService.save(user);

        return startSession(user, Role.USER, null, request.userAgent());
    }

    public AuthResponse storeLogin(StoreLoginRequest request) {
        User user = authenticate(normalizeIdentifier(request.identifier()), request.password(), Role.USER);
        return startSession(user, Role.USER, request.deviceId(), request.userAgent());
    }

    @Transactional
    public AuthResponse storeSignup(StoreSignupRequest request) {
        String normalizedPhoneNumber = normalizePhoneNumber(request.phoneNumber());
        String normalizedEmail = normalizeOptional(request.email());
        String normalizedAddress = normalizeOptional(request.address());

        if (userService.existsByPhoneNumber(normalizedPhoneNumber)) {
            throw new IllegalArgumentException("Phone number already registered");
        }

        if (normalizedEmail != null && userService.existsByEmail(normalizedEmail)) {
            throw new IllegalArgumentException("Email already registered");
        }

        User user = new User();
        user.setUsername(normalizedPhoneNumber);
        user.setPhoneNumber(normalizedPhoneNumber);
        user.setEmail(normalizedEmail);
        user.setAddress(normalizedAddress);
        user.setPassword(securityConfig.passwordEncoder().encode(request.password()));
        user.setRole(Role.USER);

        userService.save(user);

        return startSession(user, Role.USER, null, request.userAgent());
    }

    private User authenticate(String identifier, String password, Role role) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(identifier, password));
        UserDetails principal = (UserDetails) authentication.getPrincipal();
        return userService.findByUsername(principal.getUsername())
                .filter(user -> user.getRole().permitsSession(role))
                .orElseThrow(() -> new BadCredentialsException("Invalid credentials"));
    }

    private AuthResponse startSession(User user, Role sessionRole, String deviceId, String userAgent) {
        var issued = refreshTokenService.createSession(user, sessionRole, deviceId, userAgent);
        return new AuthResponse(jwtService.generateAccessToken(issued.session()), issued.credential(), toAuthUserResponse(user));
    }

    private AuthUserResponse toAuthUserResponse(User user) {
        return new AuthUserResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getPhoneNumber()
        );
    }

    private String normalizePhoneNumber(String phoneNumber) {
        String normalized = User.normalizePhone(normalizeIdentifier(phoneNumber));

        if (normalized.isBlank()) {
            throw new IllegalArgumentException("Phone number is required");
        }

        return normalized;
    }

    private String normalizeIdentifier(String identifier) {
        if (identifier == null) {
            throw new IllegalArgumentException("Identifier is required");
        }

        return identifier.trim();
    }

    private String normalizeOptional(String value) {
        if (value == null) {
            return null;
        }

        String trimmed = value.trim();
        return Objects.equals(trimmed, "") ? null : trimmed;
    }
}
