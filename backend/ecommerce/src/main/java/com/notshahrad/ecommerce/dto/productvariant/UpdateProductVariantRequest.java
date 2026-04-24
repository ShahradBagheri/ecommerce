package com.notshahrad.ecommerce.dto.productvariant;

import java.math.BigDecimal;

public record UpdateProductVariantRequest(Long id,
                                          String name,
                                          Long productId,
                                          BigDecimal amount,
                                          Long unitId,
                                          BigDecimal baseUnitAmount) {
}
