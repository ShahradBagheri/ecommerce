package com.notshahrad.ecommerce.dto.order;

import java.math.BigDecimal;

public record OrderItemResponse(
        Long id,
        Long productVariantId,
        Long quantity,
        BigDecimal unitPrice,
        BigDecimal totalPrice
) {
}
