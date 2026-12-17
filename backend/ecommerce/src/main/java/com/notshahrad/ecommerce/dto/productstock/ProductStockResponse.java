package com.notshahrad.ecommerce.dto.productstock;

import java.math.BigDecimal;

public record ProductStockResponse(Long id,
                                   Long productId,
                                   String productName,
                                   BigDecimal quantity,
                                   Long productVariantId,
                                   String productVariantName,
                                   String baseUnitName) {
}
