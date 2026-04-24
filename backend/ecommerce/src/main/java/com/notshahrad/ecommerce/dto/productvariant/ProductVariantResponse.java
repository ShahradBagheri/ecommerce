package com.notshahrad.ecommerce.dto.productvariant;

import com.notshahrad.ecommerce.enums.ProductStockType;

import java.math.BigDecimal;

public record ProductVariantResponse(Long id,
                                     String name,
                                     Long productId,
                                     String productName,
                                     BigDecimal amount,
                                     Long unitId,
                                     BigDecimal baseUnitAmount,
                                     ProductStockType productStockType) {
}
