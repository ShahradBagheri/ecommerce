package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.base.BaseServiceImpl;
import com.notshahrad.ecommerce.entity.Cart;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.repository.CartRepository;
import com.notshahrad.ecommerce.service.CartService;
import org.springframework.stereotype.Service;

@Service
public class CartServiceImpl extends BaseServiceImpl<Cart,Long> implements CartService {

    private final CartRepository cartRepository;

    protected CartServiceImpl(CartRepository repository) {
        super(repository);
        this.cartRepository = repository;
    }

    @Override
    public java.util.Optional<Cart> findByUser(User user) {
        return cartRepository.findByUser(user);
    }

    @Override
    public Cart getOrCreateByUser(User user) {
        return findByUser(user).orElseGet(() -> {
            Cart cart = new Cart();
            cart.setUser(user);
            return save(cart);
        });
    }
}
