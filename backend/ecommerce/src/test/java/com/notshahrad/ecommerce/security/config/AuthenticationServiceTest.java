package com.notshahrad.ecommerce.security.config;

import com.notshahrad.ecommerce.dto.auth.AuthResponse;
import com.notshahrad.ecommerce.dto.auth.LoginRequest;
import com.notshahrad.ecommerce.dto.auth.SignupRequest;
import com.notshahrad.ecommerce.dto.auth.StoreLoginRequest;
import com.notshahrad.ecommerce.dto.auth.StoreSignupRequest;
import com.notshahrad.ecommerce.entity.RefreshToken;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.enums.Role;
import com.notshahrad.ecommerce.security.jwt.JwtService;
import com.notshahrad.ecommerce.service.RefreshTokenService;
import com.notshahrad.ecommerce.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthenticationServiceTest {

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private JwtService jwtService;

    @Mock
    private RefreshTokenService refreshTokenService;

    @Mock
    private UserService userService;

    @Mock
    private SecurityConfig securityConfig;

    @Mock
    private PasswordEncoder passwordEncoder;

    private AuthenticationService authenticationService;

    @BeforeEach
    void setUp() {
        authenticationService = new AuthenticationService(
                authenticationManager,
                jwtService,
                userService,
                refreshTokenService,
                securityConfig
        );
    }

    @Test
    void loginGeneratesTokensAndPersistsRefreshToken() {
        User user = new User();
        user.setUsername("alice");
        user.setEmail("alice@example.com");
        user.setPhoneNumber("123");
        user.setRole(Role.ADMIN);

        Authentication authentication = new UsernamePasswordAuthenticationToken(
                new org.springframework.security.core.userdetails.User("alice", "pw", List.of(new SimpleGrantedAuthority("ROLE_USER"))),
                "pw",
                List.of(new SimpleGrantedAuthority("ROLE_USER"))
        );

        when(authenticationManager.authenticate(any())).thenReturn(authentication);
        when(userService.findByUsername("alice")).thenReturn(Optional.of(user));
        RefreshToken session = new RefreshToken();
        when(refreshTokenService.createSession(user, Role.ADMIN, "device", "agent"))
                .thenReturn(new RefreshTokenService.IssuedSession(session, "refresh"));
        when(jwtService.generateAccessToken(session)).thenReturn("access");

        AuthResponse response = authenticationService.login(new LoginRequest("alice", "pw", "device", "agent"));

        assertEquals("access", response.accessToken());
        assertEquals("refresh", response.refreshToken());
        assertEquals("alice", response.user().username());
    }

    @Test
    void signupRejectsDuplicateUsername() {
        when(userService.existsByUsername("alice")).thenReturn(true);

        assertThrows(IllegalArgumentException.class, () -> authenticationService.signup(new SignupRequest("a@b.com", "alice", "pw", "123456789", "addr", "agent")));
    }

    @Test
    void storeLoginGeneratesTokens() {
        User user = new User();
        user.setUsername("123456789");
        user.setEmail("a@b.com");
        user.setRole(Role.USER);

        Authentication authentication = new UsernamePasswordAuthenticationToken(
                new org.springframework.security.core.userdetails.User("123456789", "pw", List.of(new SimpleGrantedAuthority("ROLE_USER"))),
                "pw",
                List.of(new SimpleGrantedAuthority("ROLE_USER"))
        );

        when(authenticationManager.authenticate(any())).thenReturn(authentication);
        when(userService.findByUsername("123456789")).thenReturn(Optional.of(user));
        RefreshToken session = new RefreshToken();
        when(refreshTokenService.createSession(user, Role.USER, null, "agent"))
                .thenReturn(new RefreshTokenService.IssuedSession(session, "store-refresh"));
        when(jwtService.generateAccessToken(session)).thenReturn("store-access");

        AuthResponse response = authenticationService.storeLogin(new StoreLoginRequest("123456789", "pw", null, "agent"));

        assertNotNull(response);
        assertEquals("store-access", response.accessToken());
    }

    @Test
    void storeSignupCreatesUserAndTokens() {
        when(securityConfig.passwordEncoder()).thenReturn(passwordEncoder);
        when(userService.existsByPhoneNumber("123456789")).thenReturn(false);
        when(userService.existsByEmail("a@b.com")).thenReturn(false);
        when(passwordEncoder.encode("pw")).thenReturn("encoded");
        when(userService.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        RefreshToken session = new RefreshToken();
        when(refreshTokenService.createSession(any(User.class), org.mockito.ArgumentMatchers.eq(Role.USER), org.mockito.ArgumentMatchers.isNull(), org.mockito.ArgumentMatchers.eq("agent")))
                .thenReturn(new RefreshTokenService.IssuedSession(session, "refresh"));
        when(jwtService.generateAccessToken(session)).thenReturn("access");

        AuthResponse response = authenticationService.storeSignup(new StoreSignupRequest("123456789", "pw", "a@b.com", "addr", "agent"));

        assertNotNull(response);
        assertEquals("access", response.accessToken());
        verify(userService).save(any(User.class));
    }
}
