package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.dto.auth.SignupVerificationResponse;
import com.notshahrad.ecommerce.dto.auth.StoreSignupRequest;
import com.notshahrad.ecommerce.entity.PendingSignup;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.enums.Role;
import com.notshahrad.ecommerce.repository.PendingSignupRepository;
import com.notshahrad.ecommerce.service.SignupSmsSender;
import com.notshahrad.ecommerce.service.UserService;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

@Service
public class StoreSignupService {

    private static final Duration SIGNUP_LIFETIME = Duration.ofHours(3);
    private static final Duration CODE_LIFETIME = Duration.ofMinutes(10);
    private static final int MAX_FAILED_ATTEMPTS = 5;
    private static final int MAX_SENDS = 3;

    private final SecureRandom random = new SecureRandom();
    private final PendingSignupRepository pendingSignups;
    private final UserService users;
    private final PasswordEncoder passwordEncoder;
    private final SignupSmsSender sms;

    public StoreSignupService(PendingSignupRepository pendingSignups, UserService users,
                              PasswordEncoder passwordEncoder, SignupSmsSender sms) {
        this.pendingSignups = pendingSignups;
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.sms = sms;
    }

    @Transactional
    public SignupVerificationResponse start(StoreSignupRequest request) {
        String phone = User.normalizeMobile(request.phoneNumber());
        if (!phone.matches("09[0-9]{9}|\\+(?!98)[1-9][0-9]{7,14}")) {
            throw new IllegalArgumentException("Enter a valid mobile number with its country code");
        }
        String email = User.normalizeEmail(request.email());
        if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("Password exceeds 72 UTF-8 bytes");
        }

        PendingSignup signup = pendingSignups.findByPhoneNumber(phone).orElseGet(PendingSignup::new);
        Instant now = Instant.now();
        ensureAvailable(phone, email);
        if (signup.getExpiresAt() == null || !now.isBefore(signup.getExpiresAt())) {
            signup.setExpiresAt(now.plus(SIGNUP_LIFETIME));
            signup.setFailedAttempts(0);
            signup.setSendCount(0);
        } else if (now.isBefore(signup.getNextSendAt()) || signup.getSendCount() >= MAX_SENDS
                || signup.getFailedAttempts() >= MAX_FAILED_ATTEMPTS) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Verification request limit reached");
        }

        String code = String.format(Locale.ROOT, "%06d", random.nextInt(1_000_000));
        signup.setPhoneNumber(phone);
        signup.setEmail(email);
        signup.setPasswordHash(passwordEncoder.encode(request.password()));
        signup.setVerificationId(UUID.randomUUID());
        signup.setCodeHash(passwordEncoder.encode(code));
        signup.setCodeExpiresAt(now.plus(CODE_LIFETIME));
        signup.setNextSendAt(now.plusSeconds(60));
        signup.setSendCount(signup.getSendCount() + 1);
        try {
            pendingSignups.saveAndFlush(signup);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A verification request is already in progress");
        }
        sms.sendSignupCode(phone, code);
        return new SignupVerificationResponse(signup.getVerificationId());
    }

    @Transactional
    public Optional<User> activate(UUID verificationId, String code) {
        var result = pendingSignups.findByVerificationId(verificationId);
        if (result.isEmpty()) return Optional.empty();

        PendingSignup signup = result.get();
        Instant now = Instant.now();
        if (!now.isBefore(signup.getExpiresAt()) || !now.isBefore(signup.getCodeExpiresAt())
                || signup.getFailedAttempts() >= MAX_FAILED_ATTEMPTS) {
            return Optional.empty();
        }
        if (!passwordEncoder.matches(code, signup.getCodeHash())) {
            signup.setFailedAttempts(signup.getFailedAttempts() + 1);
            return Optional.empty();
        }

        ensureAvailable(signup.getPhoneNumber(), signup.getEmail());
        User user = new User();
        user.setUsername(signup.getPhoneNumber());
        user.setPhoneNumber(signup.getPhoneNumber());
        user.setEmail(signup.getEmail());
        user.setPassword(signup.getPasswordHash());
        user.setRole(Role.USER);
        User saved = users.save(user);
        pendingSignups.delete(signup);
        return Optional.of(saved);
    }

    @Scheduled(fixedDelay = 60_000)
    @Transactional
    public void deleteExpired() {
        pendingSignups.deleteExpired(Instant.now());
    }

    private void ensureAvailable(String phone, String email) {
        if (users.existsByPhoneNumber(phone) || users.existsByUsername(phone) || hasLegacyPhoneFormat(phone)) {
            throw new IllegalArgumentException("Phone number already registered");
        }
        if (email != null && users.existsByEmail(email)) {
            throw new IllegalArgumentException("Email already registered");
        }
    }

    private boolean hasLegacyPhoneFormat(String phone) {
        if (phone.startsWith("09")) {
            String international = "98" + phone.substring(1);
            return users.existsByPhoneNumber("+" + international) || users.existsByPhoneNumber("00" + international);
        }
        return users.existsByPhoneNumber("00" + phone.substring(1));
    }
}
