package com.notshahrad.ecommerce.dto.invoice;

import com.notshahrad.ecommerce.enums.InvoiceStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record InvoiceResponse(
        Long id,
        Long userId,
        Long orderId,
        LocalDateTime invoiceDate,
        LocalDateTime dueDate,
        InvoiceStatus status,
        List<InvoiceItemResponse> items
) {
}
