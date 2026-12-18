package com.notshahrad.ecommerce.dto.product;

import com.notshahrad.ecommerce.enums.ProductSortType;

public record ProductCardFilter(String name,
                                Long subcategoryId,
                                Long categoryId,
                                ProductSortType productSortType,
                                java.util.List<Long> brandIds,
                                Long excludeProductId,
                                Boolean soldOnly,
                                java.util.List<Long> subcategoryIds) {
    public ProductCardFilter(String name, Long subcategoryId, Long categoryId, ProductSortType productSortType,
                             java.util.List<Long> brandIds, Long excludeProductId, Boolean soldOnly) {
        this(name, subcategoryId, categoryId, productSortType, brandIds, excludeProductId, soldOnly, null);
    }

    public ProductCardFilter(String name, Long subcategoryId, Long categoryId, ProductSortType productSortType) {
        this(name, subcategoryId, categoryId, productSortType, null, null, false);
    }
}
