package com.notshahrad.ecommerce.controller;

import com.notshahrad.ecommerce.dto.auth.*;
import com.notshahrad.ecommerce.enums.Role;
import com.notshahrad.ecommerce.security.config.AuthenticationService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private static final String ADMIN_COOKIE = "AdminRefreshToken";
    private static final String STORE_COOKIE = "StoreRefreshToken";
    private static final String ADMIN_PATH = "/auth";
    private static final String STORE_PATH = "/auth/store";

    private final AuthenticationService authenticationService;
    private final long refreshExpiration;
    private final boolean allowInsecureHttp;

    public AuthController(AuthenticationService authenticationService,
                          @Value("${jwt.refresh.expiration}") long refreshExpiration,
                          @Value("${auth.cookie.allow-insecure-http:false}") boolean allowInsecureHttp) {
        this.authenticationService = authenticationService;
        this.refreshExpiration = refreshExpiration;
        this.allowInsecureHttp = allowInsecureHttp;
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@RequestBody LoginRequest request, HttpServletRequest http) {
        return signedIn(authenticationService.login(request), ADMIN_COOKIE, ADMIN_PATH, http);
    }

    @PostMapping("/refresh")
    public ResponseEntity<RefreshResponse> refreshAdmin(
            @CookieValue(name = ADMIN_COOKIE, required = false) String cookie) {
        return refreshed(cookie, Role.ADMIN);
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logoutAdmin(@CookieValue(name = ADMIN_COOKIE, required = false) String cookie,
                                            HttpServletRequest request) {
        return signedOut(cookie, Role.ADMIN, ADMIN_COOKIE, ADMIN_PATH, request);
    }

    @PostMapping("/logout-device")
    public ResponseEntity<Void> logoutDevice(Authentication principal, @RequestParam String deviceId) {
        Role role = principal.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"))
                ? Role.ADMIN : Role.USER;
        authenticationService.logoutDevice(principal.getName(), deviceId, role);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/signup")
    public ResponseEntity<AuthResponse> signup(@Valid @RequestBody SignupRequest request, HttpServletRequest http) {
        return signedIn(authenticationService.signup(request), STORE_COOKIE, STORE_PATH, http);
    }

    @PostMapping("/store/login")
    public ResponseEntity<AuthResponse> storeLogin(@Valid @RequestBody StoreLoginRequest request, HttpServletRequest http) {
        return signedIn(authenticationService.storeLogin(request), STORE_COOKIE, STORE_PATH, http);
    }

    @PostMapping("/store/signup")
    public ResponseEntity<AuthResponse> storeSignup(@Valid @RequestBody StoreSignupRequest request, HttpServletRequest http) {
        return signedIn(authenticationService.storeSignup(request), STORE_COOKIE, STORE_PATH, http);
    }

    @PostMapping("/store/refresh")
    public ResponseEntity<RefreshResponse> refreshStore(
            @CookieValue(name = STORE_COOKIE, required = false) String cookie) {
        return refreshed(cookie, Role.USER);
    }

    @PostMapping("/store/logout")
    public ResponseEntity<Void> logoutStore(@CookieValue(name = STORE_COOKIE, required = false) String cookie,
                                            HttpServletRequest request) {
        return signedOut(cookie, Role.USER, STORE_COOKIE, STORE_PATH, request);
    }

    @GetMapping("/validate")
    public ResponseEntity<Void> validateToken() {
        return ResponseEntity.noContent().build();
    }

    private ResponseEntity<AuthResponse> signedIn(AuthResponse auth, String name, String path, HttpServletRequest request) {
        return ResponseEntity.ok()
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .header(HttpHeaders.SET_COOKIE, refreshCookie(name, path, auth.refreshToken(), refreshExpiration / 1000, request))
                .body(new AuthResponse(auth.accessToken(), null, auth.user()));
    }

    private ResponseEntity<RefreshResponse> refreshed(String cookie, Role role) {
        return ResponseEntity.ok()
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(authenticationService.refreshToken(cookie, role));
    }

    private ResponseEntity<Void> signedOut(String cookie, Role role, String name, String path, HttpServletRequest request) {
        authenticationService.logout(cookie, role, request.getHeader(HttpHeaders.AUTHORIZATION));
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, refreshCookie(name, path, "", 0, request))
                .build();
    }

    private String refreshCookie(String name, String path, String value, long maxAge, HttpServletRequest request) {
        return ResponseCookie.from(name, value)
                .httpOnly(true)
                .secure(request.isSecure() || !allowInsecureHttp)
                .sameSite("Lax")
                .path(path)
                .maxAge(maxAge)
                .build().toString();
    }
}
