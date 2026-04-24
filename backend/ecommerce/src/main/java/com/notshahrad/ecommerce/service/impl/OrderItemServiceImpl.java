package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.base.BaseServiceImpl;
import com.notshahrad.ecommerce.entity.OrderItem;
import com.notshahrad.ecommerce.repository.OrderItemRepository;
import com.notshahrad.ecommerce.service.OrderItemService;
import org.springframework.stereotype.Service;

@Service
public class OrderItemServiceImpl extends BaseServiceImpl<OrderItem, Long> implements OrderItemService {

    private final OrderItemRepository orderItemRepository;

    public OrderItemServiceImpl(OrderItemRepository orderItemRepository) {
        super(orderItemRepository);
        this.orderItemRepository = orderItemRepository;
    }

    @Override
    public OrderItem save(OrderItem orderItem) {
        return orderItemRepository.save(orderItem);
    }

    @Override
    public OrderItem update(OrderItem orderItem) {
        if (orderItem.getId() == null) {
            throw new IllegalArgumentException("OrderItem id is required for update");
        }
        orderItemRepository.findById(orderItem.getId())
                .orElseThrow(() -> new IllegalArgumentException("OrderItem not found"));
        return orderItemRepository.save(orderItem);
    }
}
