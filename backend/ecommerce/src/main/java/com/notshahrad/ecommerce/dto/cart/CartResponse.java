package com.notshahrad.ecommerce.dto.cart;

import java.util.List;

public record CartResponse(
        Long userId,
        String username,
        List<CartItemResponse> items
) {
}
