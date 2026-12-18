package com.notshahrad.ecommerce.dto.showcaseitem;

public record SaveShowcaseItemRequest(
        Long brandId,
        Long productId,
        Long categoryId,
        Long subcategoryId,
        String imageUrl,
        Boolean mini,
        Boolean foodOnly,
        Long priority
) {
}
