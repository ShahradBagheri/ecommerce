package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.base.BaseServiceImpl;
import com.notshahrad.ecommerce.entity.Order;
import com.notshahrad.ecommerce.dto.sale.SaleTotals;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.repository.OrderRepository;
import com.notshahrad.ecommerce.service.OrderService;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class OrderServiceImpl extends BaseServiceImpl<Order, Long> implements OrderService {

    private final OrderRepository orderRepository;

    private final SaleSettingsService saleSettings;

    public OrderServiceImpl(OrderRepository orderRepository, SaleSettingsService saleSettings) {
        super(orderRepository);
        this.orderRepository = orderRepository;
        this.saleSettings = saleSettings;
    }

    @Override
    public Order save(Order order) {
        if (order.getId() == null) {
            saleSettings.calculate(SaleTotals.subtotal(order), !order.getItems().isEmpty()).applyTo(order);
        }
        return orderRepository.save(order);
    }

    @Override
    public Order update(Order order) {
        if (order.getId() == null) {
            throw new IllegalArgumentException("Order id is required for update");
        }
        orderRepository.findById(order.getId())
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));
        SaleTotals.calculate(SaleTotals.subtotal(order), order.getShippingAmount(), order.getTaxPercentage()).applyTo(order);
        return orderRepository.save(order);
    }

    @Override
    public List<Order> findByUser(User user) {
        return orderRepository.findByUserOrderByOrderDateDesc(user);
    }
}
