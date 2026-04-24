package com.notshahrad.ecommerce.controller;

import com.notshahrad.ecommerce.dto.auth.*;
import com.notshahrad.ecommerce.security.config.AuthenticationService;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
public class AuthController {

    @Value("${jwt.refresh.expiration}")
    private long refreshExpiration;
    private final AuthenticationService authenticationService;

    public AuthController(AuthenticationService authenticationService) {
        this.authenticationService = authenticationService;
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@RequestBody LoginRequest request,
                                              HttpServletResponse response) {

        AuthResponse auth = authenticationService.login(request);

        Cookie cookie = new Cookie("RefreshToken", auth.refreshToken());
        cookie.setHttpOnly(true);
        cookie.setSecure(true);
        cookie.setPath("/auth");
        cookie.setMaxAge((int) (refreshExpiration / 1000));

        response.addCookie(cookie);

        return ResponseEntity.ok(new AuthResponse(auth.accessToken(), null));
    }

    @PostMapping("/refresh")
    public ResponseEntity<RefreshResponse> refresh(HttpServletRequest request, HttpServletResponse response) {
        String refreshToken = null;
        if (request.getCookies() != null) {
            for (Cookie cookie : getCookies(request)) {
                if ("RefreshToken".equals(cookie.getName())) {
                    refreshToken = cookie.getValue();
                    break;
                }
            }
        }

        if (refreshToken == null) {
            throw new RuntimeException("Refresh token not found");
        }

        RefreshRequest refreshRequest = new RefreshRequest(refreshToken);
        try{
            RefreshResponse refreshResponse =  authenticationService.refreshToken(refreshRequest);
            return ResponseEntity.ok(refreshResponse);
        } catch (Exception e){
            Cookie deleteCookie = new Cookie("RefreshToken", null);
            deleteCookie.setHttpOnly(true);
            deleteCookie.setSecure(true);
            deleteCookie.setPath("/auth");
            deleteCookie.setMaxAge(0);

            response.addCookie(deleteCookie);

            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
    }

    private static Cookie[] getCookies(HttpServletRequest request) {
        return request.getCookies();
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout(@RequestHeader("Authorization") String header) {

        authenticationService.logout(header);

        return ResponseEntity.ok("Logged out successfully");
    }

    @PostMapping("/logout-device")
    public ResponseEntity<?> logoutDevice(
            @RequestHeader("Authorization") String header,
            @RequestParam String deviceId // or include in JSON body
    ) {
        authenticationService.logoutDevice(header, deviceId);
        return ResponseEntity.ok("Logged out from this device");
    }

    @PostMapping("/signup")
    public ResponseEntity<AuthResponse> signup(@Valid @RequestBody SignupRequest request) {
        return ResponseEntity.ok(authenticationService.signup(request));
    }

    @GetMapping("/validate")
    public ResponseEntity<?> validateToken(@RequestHeader("Authorization") String header) {
        authenticationService.validateToken(header);
        return ResponseEntity.ok("Token is valid");
    }

}