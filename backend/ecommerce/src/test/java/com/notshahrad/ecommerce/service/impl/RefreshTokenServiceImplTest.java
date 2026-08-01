package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.entity.RefreshToken;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.repository.RefreshTokenRepository;
import com.notshahrad.ecommerce.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RefreshTokenServiceImplTest {

    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    @Mock
    private UserRepository userRepository;

    private RefreshTokenServiceImpl refreshTokenService;

    @BeforeEach
    void setUp() {
        refreshTokenService = new RefreshTokenServiceImpl(refreshTokenRepository, userRepository);
        ReflectionTestUtils.setField(refreshTokenService, "refreshTokenDuration", 3_600_000L);
    }

    @Test
    void createRefreshTokenPersistsTokenWithExpiry() {
        User user = new User();
        RefreshToken created = new RefreshToken();
        when(refreshTokenRepository.save(any(RefreshToken.class))).thenAnswer(invocation -> invocation.getArgument(0));

        RefreshToken saved = refreshTokenService.createRefreshToken(user, "token", "device-1", "agent");

        assertFalse(saved.isRevoked());
        assertTrue(saved.getExpiryDate().isAfter(Instant.now()));
        verify(refreshTokenRepository).save(saved);
    }

    @Test
    void verifyExpirationThrowsForExpiredToken() {
        RefreshToken token = new RefreshToken();
        token.setExpiryDate(Instant.now().minusSeconds(60));

        assertThrows(RuntimeException.class, () -> refreshTokenService.verifyExpiration(token));
    }

    @Test
    void verifyExpirationThrowsForRevokedToken() {
        RefreshToken token = new RefreshToken();
        token.setExpiryDate(Instant.now().plusSeconds(60));
        token.setRevoked(true);

        assertThrows(RuntimeException.class, () -> refreshTokenService.verifyExpiration(token));
    }

    @Test
    void findAllByUserDelegatesToRepository() {
        User user = new User();
        List<RefreshToken> tokens = List.of(new RefreshToken());
        when(refreshTokenRepository.findAllByUser(user)).thenReturn(Optional.of(tokens));

        List<RefreshToken> result = refreshTokenService.findAllByUser(user);

        assertTrue(result.containsAll(tokens));
    }
}
