package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.entity.RefreshToken;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.enums.Role;
import com.notshahrad.ecommerce.repository.RefreshTokenRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.BadCredentialsException;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RefreshTokenServiceImplTest {

    @Mock
    private RefreshTokenRepository repository;
    private RefreshTokenServiceImpl sessions;

    @BeforeEach
    void setUp() {
        sessions = new RefreshTokenServiceImpl(repository, 5000);
    }

    @Test
    void issuesUniqueCredentialsAndStoresOnlyDigests() {
        when(repository.save(any(RefreshToken.class))).thenAnswer(invocation -> invocation.getArgument(0));
        User user = new User();
        user.setRole(Role.ADMIN);
        var first = sessions.createSession(user, Role.ADMIN, "device", "agent");
        var second = sessions.createSession(user, Role.ADMIN, "device", "agent");

        assertNotEquals(first.credential(), second.credential());
        assertNotEquals(first.credential(), first.session().getToken());
        assertEquals("device", first.session().getDeviceId());
        assertEquals(Role.ADMIN, first.session().getSessionRole());
        assertTrue(first.session().getExpiryDate().isAfter(Instant.now()));
    }

    @Test
    void rejectsMissingCredentialsWithoutQueryingDatabase() {
        assertThrows(BadCredentialsException.class, () -> sessions.requireActiveSession(null, Role.ADMIN));
        verifyNoInteractions(repository);
    }
}
