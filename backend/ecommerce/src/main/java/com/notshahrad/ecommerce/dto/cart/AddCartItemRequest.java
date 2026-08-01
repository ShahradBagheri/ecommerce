package com.notshahrad.ecommerce.dto.cart;

import java.math.BigDecimal;

public record AddCartItemRequest(Long productVariantId,
                                 Long quantity,
                                 BigDecimal price) {
}
