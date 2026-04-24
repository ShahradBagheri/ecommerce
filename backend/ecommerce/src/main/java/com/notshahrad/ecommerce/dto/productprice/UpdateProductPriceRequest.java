package com.notshahrad.ecommerce.dto.productprice;

import java.math.BigDecimal;
import java.time.LocalDate;

public record UpdateProductPriceRequest(Long id,
                                        Long variantId,
                                        BigDecimal basePrice,
                                        BigDecimal salePrice,
                                        LocalDate startDate,
                                        LocalDate endDate) {
}
