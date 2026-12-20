package com.notshahrad.ecommerce.dto.invoice;

import com.notshahrad.ecommerce.dto.sale.PriceAdjustmentRequest;
import com.notshahrad.ecommerce.enums.InvoiceStatus;

import java.util.List;

@com.fasterxml.jackson.annotation.JsonIgnoreProperties("userId")
public record InvoiceRequest(
        Long orderId,
        String dueDate,
        InvoiceStatus status,
        List<InvoiceItemRequest> items,
        List<PriceAdjustmentRequest> adjustments
) {
}
