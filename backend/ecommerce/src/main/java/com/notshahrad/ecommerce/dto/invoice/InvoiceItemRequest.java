package com.notshahrad.ecommerce.dto.invoice;

public record InvoiceItemRequest(
        Long productVariantId,
        Long quantity,
        String unitPrice
) {
}
