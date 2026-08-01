package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.entity.Cart;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.repository.CartRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CartServiceImplTest {

    @Mock
    private CartRepository cartRepository;

    private CartServiceImpl cartService;

    @BeforeEach
    void setUp() {
        cartService = new CartServiceImpl(cartRepository);
    }

    @Test
    void findByUserDelegatesToRepository() {
        User user = new User();
        Cart cart = new Cart();
        when(cartRepository.findByUser(user)).thenReturn(Optional.of(cart));

        Optional<Cart> result = cartService.findByUser(user);

        assertTrue(result.isPresent());
        assertSame(cart, result.get());
    }

    @Test
    void getOrCreateByUserCreatesNewCartWhenMissing() {
        User user = new User();
        Cart created = new Cart();
        when(cartRepository.findByUser(user)).thenReturn(Optional.empty());
        when(cartRepository.save(any(Cart.class))).thenAnswer(invocation -> {
            Cart argument = invocation.getArgument(0);
            argument.setUser(user);
            return argument;
        });

        Cart result = cartService.getOrCreateByUser(user);

        assertSame(user, result.getUser());
        verify(cartRepository).save(any(Cart.class));
    }
}
