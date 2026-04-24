package com.notshahrad.ecommerce.service;

import com.notshahrad.ecommerce.base.BaseService;
import com.notshahrad.ecommerce.entity.Cart;
import com.notshahrad.ecommerce.entity.CartItem;
import com.notshahrad.ecommerce.entity.ProductVariant;

public interface CartItemService extends BaseService<CartItem,Long> {

    java.util.Optional<CartItem> findByCartAndProductVariant(Cart cart, ProductVariant productVariant);
}
