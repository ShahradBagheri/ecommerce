package com.notshahrad.ecommerce.service;

import com.notshahrad.ecommerce.base.BaseService;
import com.notshahrad.ecommerce.entity.Cart;
import com.notshahrad.ecommerce.entity.User;

public interface CartService extends BaseService<Cart,Long> {

    java.util.Optional<Cart> findByUser(User user);

    Cart getOrCreateByUser(User user);
}
