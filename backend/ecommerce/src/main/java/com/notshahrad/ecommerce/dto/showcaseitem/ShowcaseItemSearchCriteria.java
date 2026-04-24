package com.notshahrad.ecommerce.dto.showcaseitem;

public record ShowcaseItemSearchCriteria(
        String productName,
        String categoryName,
        String subcategoryName,
        Boolean mini
) {
}
