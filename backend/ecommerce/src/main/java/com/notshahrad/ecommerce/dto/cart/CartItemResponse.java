package com.notshahrad.ecommerce.dto.cart;

import java.math.BigDecimal;

public record CartItemResponse(
        Long id,
        Long productVariantId,
        String productName,
        BigDecimal variantAmount,
        String unitName,
        Long quantity,
        BigDecimal pricePerUnit
) {
}
