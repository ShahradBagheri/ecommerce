package com.notshahrad.ecommerce.dto.productstock;

import java.math.BigDecimal;

public record UpdateProductStockRequest(Long id,
                                        Long productId,
                                        BigDecimal quantity,
                                        Long productVariantId) {
}
