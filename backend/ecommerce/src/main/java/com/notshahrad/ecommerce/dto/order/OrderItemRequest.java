package com.notshahrad.ecommerce.dto.order;

public record OrderItemRequest(
        Long productVariantId,
        Long quantity,
        String unitPrice
) {
}
