package com.notshahrad.ecommerce.repository;

import com.notshahrad.ecommerce.entity.Cart;
import com.notshahrad.ecommerce.entity.CartItem;
import com.notshahrad.ecommerce.entity.ProductVariant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CartItemRepository extends JpaRepository<CartItem, Long> {

    java.util.Optional<CartItem> findByCartAndProductVariant(Cart cart, ProductVariant productVariant);
}
