package com.notshahrad.ecommerce.dto.product;

import com.notshahrad.ecommerce.enums.ProductSortType;

public record ProductCardFilter(String name,
                                Long subcategoryId,
                                Long categoryId,
                                ProductSortType productSortType,
                                java.util.List<Long> brandIds,
                                Long excludeProductId,
                                Boolean soldOnly,
                                Boolean foodOnly) {
    public ProductCardFilter(String name, Long subcategoryId, Long categoryId, ProductSortType productSortType,
                             java.util.List<Long> brandIds, Long excludeProductId, Boolean soldOnly) {
        this(name, subcategoryId, categoryId, productSortType, brandIds, excludeProductId, soldOnly, false);
    }

    public ProductCardFilter(String name, Long subcategoryId, Long categoryId, ProductSortType productSortType) {
        this(name, subcategoryId, categoryId, productSortType, null, null, false);
    }
}
