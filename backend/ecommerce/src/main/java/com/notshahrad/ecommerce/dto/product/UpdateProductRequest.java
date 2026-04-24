package com.notshahrad.ecommerce.dto.product;

import com.notshahrad.ecommerce.enums.ProductStockType;

public record UpdateProductRequest(Long id,
                                   String name,
                                   String description,
                                   String imageUrl,
                                   Long baseUnitId,
                                   Long subCategoryId,
                                   ProductStockType productStockType,
                                   Long priority) {
}
