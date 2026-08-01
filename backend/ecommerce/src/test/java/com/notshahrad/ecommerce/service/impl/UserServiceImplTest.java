package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceImplTest {

    @Mock
    private UserRepository userRepository;

    private UserServiceImpl userService;

    @BeforeEach
    void setUp() {
        userService = new UserServiceImpl(userRepository);
    }

    @Test
    void findByUsernameDelegatesToRepository() {
        User user = new User();
        when(userRepository.findByUsername("alice")).thenReturn(Optional.of(user));

        Optional<User> result = userService.findByUsername("alice");

        assertTrue(result.isPresent());
        assertEquals(user, result.get());
    }

    @Test
    void findByLoginIdentifierNormalizesPhoneNumber() {
        User user = new User();
        when(userRepository.findByUsernameOrEmailOrPhoneNumber("(555) 123-4567", "(555) 123-4567", "(555) 123-4567"))
                .thenReturn(Optional.empty());
        when(userRepository.findByUsernameOrEmailOrPhoneNumber("5551234567", "5551234567", "5551234567"))
                .thenReturn(Optional.of(user));

        Optional<User> result = userService.findByLoginIdentifier("(555) 123-4567");

        assertTrue(result.isPresent());
        assertEquals(user, result.get());
    }

    @Test
    void existsByEmailDelegatesToRepository() {
        when(userRepository.existsByEmail("a@b.com")).thenReturn(true);

        boolean result = userService.existsByEmail("a@b.com");

        assertTrue(result);
        verify(userRepository).existsByEmail("a@b.com");
    }
}
