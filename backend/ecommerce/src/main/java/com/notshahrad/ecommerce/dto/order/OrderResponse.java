package com.notshahrad.ecommerce.dto.order;

import com.notshahrad.ecommerce.enums.OrderStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderResponse(
        Long id,
        Long userId,
        LocalDateTime orderDate,
        OrderStatus status,
        List<OrderItemResponse> items
) {
}
