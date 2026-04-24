package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.base.BaseServiceImpl;
import com.notshahrad.ecommerce.entity.CartItem;
import com.notshahrad.ecommerce.repository.CartItemRepository;
import com.notshahrad.ecommerce.service.CartItemService;
import org.springframework.stereotype.Service;

@Service
public class CartItemServiceImpl extends BaseServiceImpl<CartItem,Long> implements CartItemService {

    private final CartItemRepository cartItemRepository;

    protected CartItemServiceImpl(CartItemRepository repository) {
        super(repository);
        this.cartItemRepository = repository;
    }

    @Override
    public java.util.Optional<CartItem> findByCartAndProductVariant(com.notshahrad.ecommerce.entity.Cart cart,
                                                                    com.notshahrad.ecommerce.entity.ProductVariant productVariant) {
        return cartItemRepository.findByCartAndProductVariant(cart, productVariant);
    }
}
