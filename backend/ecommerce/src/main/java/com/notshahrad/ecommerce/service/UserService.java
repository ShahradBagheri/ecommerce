package com.notshahrad.ecommerce.service;

import com.notshahrad.ecommerce.base.BaseService;
import com.notshahrad.ecommerce.entity.User;

import java.util.Optional;

public interface UserService extends BaseService<User,Long> {

    Optional<User> findByUsername(String username);

    Optional<User> findByEmail(String email);

    Optional<User> findByPhoneNumber(String phoneNumber);

    Optional<User> findByLoginIdentifier(String identifier);

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);

    boolean existsByPhoneNumber(String phoneNumber);
}
