package com.notshahrad.ecommerce.dto.invoice;

import java.math.BigDecimal;

public record InvoiceItemResponse(
        Long id,
        Long productVariantId,
        Long quantity,
        BigDecimal unitPrice,
        BigDecimal totalPrice
) {
}
