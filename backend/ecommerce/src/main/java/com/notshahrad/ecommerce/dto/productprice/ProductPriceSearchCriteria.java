package com.notshahrad.ecommerce.dto.productprice;

public record ProductPriceSearchCriteria(String productName,
                                         String variantName,
                                         Long variantId) {
}
