package com.notshahrad.ecommerce.dto.productvariant;

public record ProductVariantSearchCriteria(String name,
                                           String productName,
                                           Double amount,
                                           Long unitId,
                                           Double baseUnitAmount) {
}
