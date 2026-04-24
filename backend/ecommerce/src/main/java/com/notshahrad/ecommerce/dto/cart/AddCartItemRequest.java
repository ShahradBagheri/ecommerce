package com.notshahrad.ecommerce.dto.cart;

public record AddCartItemRequest(String username,
                                 Long productVariantId,
                                 Long quantity) {
}
