package com.notshahrad.ecommerce.dto.stockmovement;

import java.math.BigDecimal;

public record UpdateStockMovementRequest(Long id,
                                         Long productId,
                                         Long productVariantId,
                                         BigDecimal moveAmount,
                                         Long movementTypeId) {
}
