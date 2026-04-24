package com.notshahrad.ecommerce.dto.invoice;

import com.notshahrad.ecommerce.enums.InvoiceStatus;

import java.util.List;

public record InvoiceRequest(
        Long userId,
        Long orderId,
        String dueDate,
        InvoiceStatus status,
        List<InvoiceItemRequest> items
) {
}
