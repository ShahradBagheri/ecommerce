package com.notshahrad.ecommerce.dto.order;

import com.notshahrad.ecommerce.enums.OrderStatus;
import com.notshahrad.ecommerce.entity.PriceAdjustment;

import com.notshahrad.ecommerce.enums.PaymentStatus;
import java.time.Instant;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public record OrderResponse(
        Long id,
        String orderNumber,
        Long userId,
        LocalDateTime orderDate,
        OrderStatus status,
        BigDecimal simulatedPaymentTotal,
        PaymentStatus paymentStatus,
        Instant paymentExpiresAt,
        BigDecimal subtotal,
        BigDecimal shippingAmount,
        BigDecimal taxPercentage,
        BigDecimal taxAmount,
        BigDecimal totalPrice,
        List<PriceAdjustment> adjustments,
        String deliveryName,
        String deliveryEmail,
        String deliveryAddress,
        String deliveryCity,
        String deliveryPostalCode,
        BigDecimal deliveryLatitude,
        BigDecimal deliveryLongitude,
        LocalDate deliveryDate,
        LocalTime deliveryStart,
        LocalTime deliveryEnd,
        String deliveryTimezone,
        List<OrderItemResponse> items
) {
}
