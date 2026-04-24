package com.notshahrad.ecommerce.dto.productstock;

import java.math.BigDecimal;

public record SaveProductStockRequest(Long productId,
                                      BigDecimal quantity,
                                      Long productVariantId) {
}
