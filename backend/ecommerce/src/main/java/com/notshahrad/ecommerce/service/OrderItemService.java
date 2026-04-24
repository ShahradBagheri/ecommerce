package com.notshahrad.ecommerce.service;

import com.notshahrad.ecommerce.base.BaseService;
import com.notshahrad.ecommerce.entity.OrderItem;

public interface OrderItemService extends BaseService<OrderItem, Long> {
    OrderItem save(OrderItem orderItem);

    OrderItem update(OrderItem orderItem);
}
