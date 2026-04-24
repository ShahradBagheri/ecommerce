package com.notshahrad.ecommerce.repository;

import com.notshahrad.ecommerce.entity.Cart;
import com.notshahrad.ecommerce.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CartRepository extends JpaRepository<Cart, Long> {

    java.util.Optional<Cart> findByUser(User user);
}
