package com.notshahrad.ecommerce.dto.invoice;

import com.notshahrad.ecommerce.enums.InvoiceStatus;
import com.notshahrad.ecommerce.dto.delivery.OrderDeliveryResponse;
import com.notshahrad.ecommerce.entity.PriceAdjustment;

import java.time.LocalDateTime;
import java.util.List;

public record InvoiceResponse(
        Long id,
        Long userId,
        Long orderId,
        LocalDateTime invoiceDate,
        LocalDateTime dueDate,
        InvoiceStatus status,
        OrderDeliveryResponse delivery,
        List<PriceAdjustment> adjustments,
        List<InvoiceItemResponse> items
) {
}
