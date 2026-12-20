package com.notshahrad.ecommerce.dto.order;

import com.notshahrad.ecommerce.dto.sale.PriceAdjustmentRequest;
import com.notshahrad.ecommerce.enums.OrderStatus;

import java.util.List;

public record OrderRequest(
        Long userId,
        OrderStatus status,
        List<OrderItemRequest> items,
        List<PriceAdjustmentRequest> adjustments
) {
}
