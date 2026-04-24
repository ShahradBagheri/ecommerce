package com.notshahrad.ecommerce.dto.stockmovement;

import java.math.BigDecimal;

public record SaveStockMovementRequest(Long productId,
                                       Long productVariantId,
                                       BigDecimal moveAmount,
                                       Long movementTypeId) {
}
