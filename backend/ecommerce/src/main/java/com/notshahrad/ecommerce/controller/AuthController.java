package com.notshahrad.ecommerce.controller;

import com.notshahrad.ecommerce.dto.ErrorResponse;
import com.notshahrad.ecommerce.dto.auth.*;
import com.notshahrad.ecommerce.enums.Role;
import com.notshahrad.ecommerce.security.config.AuthenticationService;
import com.notshahrad.ecommerce.service.impl.StoreSignupService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private static final String ADMIN_COOKIE = "AdminRefreshToken";
    private static final String STORE_COOKIE = "StoreRefreshToken";
    private static final String ADMIN_PATH = "/auth";
    private static final String STORE_PATH = "/auth/store";

    private final AuthenticationService authenticationService;
    private final StoreSignupService signups;
    private final long refreshExpiration;
    private final boolean allowInsecureHttp;

    public AuthController(AuthenticationService authenticationService,
                          StoreSignupService signups,
                          @Value("${jwt.refresh.expiration}") long refreshExpiration,
                          @Value("${auth.cookie.allow-insecure-http:false}") boolean allowInsecureHttp) {
        this.authenticationService = authenticationService;
        this.signups = signups;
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

    @PostMapping("/store/login")
    public ResponseEntity<AuthResponse> storeLogin(@Valid @RequestBody StoreLoginRequest request, HttpServletRequest http) {
        return signedIn(authenticationService.storeLogin(request), STORE_COOKIE, STORE_PATH, http);
    }

    @PostMapping({"/store/signup", "/signup"})
    public ResponseEntity<SignupVerificationResponse> storeSignup(@Valid @RequestBody StoreSignupRequest request) {
        return ResponseEntity.accepted()
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(signups.start(request));
    }

    @PostMapping("/store/signup/verify")
    public ResponseEntity<AuthResponse> verifyStoreSignup(@Valid @RequestBody SignupVerificationRequest request,
                                                          HttpServletRequest http) {
        return authenticationService.verifyStoreSignup(request)
                .map(auth -> signedIn(auth, STORE_COOKIE, STORE_PATH, http))
                .orElseGet(() -> ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY)
                        .header(HttpHeaders.CACHE_CONTROL, "no-store")
                        .build());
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

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ErrorResponse> handleRequestStatus(ResponseStatusException exception) {
        return ResponseEntity.status(exception.getStatusCode())
                .body(new ErrorResponse(exception.getStatusCode().value(), exception.getReason()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(MethodArgumentNotValidException exception) {
        String message = exception.getBindingResult().getFieldErrors().stream()
                .map(error -> error.getField() + " " + error.getDefaultMessage())
                .findFirst().orElse("Invalid authentication request");
        return ResponseEntity.badRequest().body(new ErrorResponse(HttpStatus.BAD_REQUEST.value(), message));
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
