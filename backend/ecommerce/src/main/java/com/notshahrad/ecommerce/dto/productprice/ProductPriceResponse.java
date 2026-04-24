package com.notshahrad.ecommerce.dto.productprice;

import java.math.BigDecimal;
import java.time.LocalDate;

public record ProductPriceResponse(Long id,
                                   Long variantId,
                                   String variantName,
                                   BigDecimal basePrice,
                                   BigDecimal salePrice,
                                   LocalDate startDate,
                                   LocalDate endDate) {
}
