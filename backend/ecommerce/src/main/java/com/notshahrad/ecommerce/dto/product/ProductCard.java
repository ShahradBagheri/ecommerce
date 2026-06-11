package com.notshahrad.ecommerce.dto.product;

import java.math.BigDecimal;

public record ProductCard(Long productId,
                          String productName,
                          String productDescription,
                          String productImageUrl,
                          BigDecimal basePrice,
                          BigDecimal salePrice,
                          Long discountPercentage,
                          Boolean hasStock) {
}
