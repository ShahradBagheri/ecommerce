package com.notshahrad.ecommerce.service;

import com.notshahrad.ecommerce.base.BaseService;
import com.notshahrad.ecommerce.entity.Order;

public interface OrderService extends BaseService<Order, Long> {
    Order save(Order order);

    Order update(Order order);
}
