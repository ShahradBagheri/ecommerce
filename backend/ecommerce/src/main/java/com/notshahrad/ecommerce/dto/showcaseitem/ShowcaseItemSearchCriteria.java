package com.notshahrad.ecommerce.dto.showcaseitem;

public record ShowcaseItemSearchCriteria(
        String brandName,
        String productName,
        String categoryName,
        String subcategoryName,
        Boolean mini
) {
}
