package com.notshahrad.ecommerce.dto.showcaseitem;

public record ShowcaseItemResponse(
        Long id,
        Long brandId,
        Long productId,
        String brandName,
        String productName,
        Long categoryId,
        String categoryName,
        Long subcategoryId,
        String subcategoryName,
        String imageUrl,
        Boolean mini,
        String caption,
        Long[] subcategoryIds,
        Long priority
) {
}
