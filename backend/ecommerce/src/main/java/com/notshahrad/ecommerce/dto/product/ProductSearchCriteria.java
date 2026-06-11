package com.notshahrad.ecommerce.dto.product;

import com.notshahrad.ecommerce.enums.ProductStockType;

public record ProductSearchCriteria(String productName,
                                    String productDescription,
                                    Long categoryId,
                                    Long subcategoryId,
                                    Long unitId,
                                    ProductStockType productStockType) {
}
