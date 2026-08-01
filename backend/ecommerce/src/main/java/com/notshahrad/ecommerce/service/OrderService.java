package com.notshahrad.ecommerce.service;

import com.notshahrad.ecommerce.base.BaseService;
import com.notshahrad.ecommerce.entity.Order;
import com.notshahrad.ecommerce.entity.User;

import java.util.List;

public interface OrderService extends BaseService<Order, Long> {
    Order save(Order order);

    Order update(Order order);

    List<Order> findByUser(User user);
}
