package com.notshahrad.ecommerce.dto.productvariant;

import java.math.BigDecimal;

public record ProductVariantDetailsResponse(Long id,
                                            String name,
                                            BigDecimal stock,
                                            BigDecimal price,
                                            BigDecimal salePrice,
                                            BigDecimal baseUnitAmount) {
}