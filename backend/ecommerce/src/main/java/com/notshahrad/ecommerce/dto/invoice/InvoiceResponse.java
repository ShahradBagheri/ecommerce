package com.notshahrad.ecommerce.dto.invoice;

import com.notshahrad.ecommerce.enums.InvoiceStatus;
import com.notshahrad.ecommerce.dto.delivery.OrderDeliveryResponse;
import com.notshahrad.ecommerce.dto.sale.PriceAdjustmentResponse;
import com.notshahrad.ecommerce.dto.admin.CustomerContact;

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
        CustomerContact customer,
        OrderDeliveryResponse delivery,
        BigDecimal subtotal,
        BigDecimal totalPrice,
        Boolean adjustmentsRecorded,
        List<PriceAdjustmentResponse> adjustments,
        List<InvoiceItemResponse> items
) {
}
