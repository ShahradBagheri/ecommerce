package com.notshahrad.ecommerce.dto.product;

import com.notshahrad.ecommerce.enums.ProductSortType;

public record ProductCardFilter(String name,
                                Long subcategoryId,
                                Long categoryId,
                                ProductSortType productSortType) {
}
