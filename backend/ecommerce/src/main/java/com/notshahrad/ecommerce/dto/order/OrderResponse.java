package com.notshahrad.ecommerce.dto.order;

import com.notshahrad.ecommerce.enums.OrderStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderResponse(
        Long id,
        String orderNumber,
        Long userId,
        LocalDateTime orderDate,
        OrderStatus status,
        BigDecimal totalPrice,
        List<OrderItemResponse> items
) {
}
