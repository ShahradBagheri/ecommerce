package com.notshahrad.ecommerce.dto.stockmovement;

import java.math.BigDecimal;

public record StockMovementResponse(Long id,
                                    Long productId,
                                    String productName,
                                    Long productVariantId,
                                    String productVariantName,
                                    BigDecimal moveAmount,
                                    Long movementTypeId) {
}
