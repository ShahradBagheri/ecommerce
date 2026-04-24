package com.notshahrad.ecommerce.security.config;

import com.notshahrad.ecommerce.dto.auth.*;
import com.notshahrad.ecommerce.entity.RefreshToken;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.enums.Role;
import com.notshahrad.ecommerce.security.jwt.JwtService;
import com.notshahrad.ecommerce.service.RefreshTokenService;
import com.notshahrad.ecommerce.service.UserService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class AuthenticationService {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final CustomUserDetailsService customUserDetailsService;
    private final RefreshTokenService refreshTokenService;
    private final UserService userService;
    private final SecurityConfig securityConfig;

    public AuthenticationService(AuthenticationManager authenticationManager,
                                 JwtService jwtService,
                                 CustomUserDetailsService customUserDetailsService,
                                 UserService userService,
                                 RefreshTokenService refreshTokenService,
                                 SecurityConfig securityConfig) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.customUserDetailsService = customUserDetailsService;
        this.refreshTokenService = refreshTokenService;
        this.userService = userService;
        this.securityConfig = securityConfig;
    }

    public AuthResponse login(LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.username(),
                        request.password()
                )
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);

        String role = authentication.getAuthorities()
                .iterator()
                .next()
                .getAuthority();

        Map<String, Object> claims = Map.of(
                "role", role
        );

        String accessToken = jwtService.generateAccessToken(
                request.username(),
                claims
        );

        String refreshToken = jwtService.generateRefreshToken(
                request.username()
        );

        UserDetails userDetails = (UserDetails) authentication.getPrincipal();
        User user = userService.findByUsername(userDetails.getUsername())
                .orElseThrow();

        String deviceId = request.deviceId();

        if (deviceId == null || deviceId.isBlank()) {
            deviceId = UUID.randomUUID().toString();
        }
        String userAgent = request.userAgent();

        refreshTokenService.createRefreshToken(user, refreshToken, deviceId, userAgent);

        return new AuthResponse(accessToken, refreshToken);
    }

    public RefreshResponse refreshToken(RefreshRequest request) {

        RefreshToken storedToken = refreshTokenService
                .findByRefreshToken(request.refreshToken())
                .orElseThrow(() -> new RuntimeException("Token not found"));

        refreshTokenService.verifyExpiration(storedToken);

        User user = storedToken.getUser();
        UserDetails userDetails = customUserDetailsService.loadUserByUsername(user.getUsername());
        String newAccessToken = jwtService.generateAccessToken(userDetails);

        return new RefreshResponse(newAccessToken);
    }

    public void logout(String header) {

        if (header == null || !header.startsWith("Bearer ")) {
            throw new RuntimeException("Invalid Authorization header");
        }

        String accessToken = header.substring(7);

        String username = jwtService.extractUsername(accessToken);

        User user = userService.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        List<RefreshToken> tokens = refreshTokenService.findAllByUser(user);

        for (RefreshToken token : tokens) {
            token.setRevoked(true);
        }

        refreshTokenService.saveAll(tokens);
    }

    public void logoutDevice(String header, String deviceId) {

        if (header == null || !header.startsWith("Bearer ")) {
            throw new RuntimeException("Invalid Authorization header");
        }

        String accessToken = header.substring(7);

        String username = jwtService.extractUsername(accessToken);

        User user = userService.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        RefreshToken token = refreshTokenService
                .findByUserAndDeviceId(user, deviceId)
                .orElseThrow(() ->
                        new RuntimeException("No token found for this device")
                );

        token.setRevoked(true);
        refreshTokenService.save(token);
    }

    public AuthResponse signup(SignupRequest request) {

        if (userService.existsByUsername(request.username())) {
            throw new RuntimeException("Username already taken");
        }

        if (userService.existsByEmail(request.email())) {
            throw new RuntimeException("Email already registered");
        }

        User user = new User();

        user.setEmail(request.email());
        user.setUsername(request.username());
        user.setPassword(securityConfig.passwordEncoder().encode(request.password()));
        user.setPhoneNumber(request.phoneNumber());
        user.setAddress(request.address());

        user.setRole(Role.USER);

        userService.save(user);

        UserDetails userDetails = org.springframework.security.core.userdetails.User
                .withUsername(user.getUsername())
                .password(user.getPassword())
                .authorities(user.getRole().name())
                .build();

        String accessToken = jwtService.generateAccessToken(userDetails);
        String refreshToken = jwtService.generateRefreshToken(userDetails);
        String deviceId = UUID.randomUUID().toString();

        refreshTokenService.createRefreshToken(user,refreshToken,deviceId,request.userAgent());
        return new AuthResponse(accessToken, refreshToken);
    }

    public void validateToken(String header) {
        if (header == null || !header.startsWith("Bearer ")) {
            throw new RuntimeException("Invalid Authorization header");
        }

        String accessToken = header.substring(7);

        // This will throw an exception if token is invalid or expired
        String username = jwtService.extractUsername(accessToken);

        User user = userService.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));
    }
}
