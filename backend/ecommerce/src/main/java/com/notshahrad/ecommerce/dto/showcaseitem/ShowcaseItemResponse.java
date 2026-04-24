package com.notshahrad.ecommerce.dto.showcaseitem;

public record ShowcaseItemResponse(
        Long id,
        Long productId,
        String productName,
        Long categoryId,
        String categoryName,
        Long subcategoryId,
        String subcategoryName,
        String imageUrl,
        Boolean mini,
        Long priority
) {
}
