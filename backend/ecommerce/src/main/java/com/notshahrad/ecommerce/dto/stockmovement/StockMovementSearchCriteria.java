package com.notshahrad.ecommerce.dto.stockmovement;

public record StockMovementSearchCriteria(Long productId,
                                          String productName,
                                          Long productVariantId,
                                          String productVariantName,
                                          Long movementTypeId) {
}
