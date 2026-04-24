package com.notshahrad.ecommerce.dto.productstock;

import java.math.BigDecimal;

public record ChangeProductStockRequest(Long id,
                                        BigDecimal amount) {
}
