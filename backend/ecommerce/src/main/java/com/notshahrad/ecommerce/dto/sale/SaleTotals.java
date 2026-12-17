package com.notshahrad.ecommerce.dto.sale;

import com.notshahrad.ecommerce.entity.Order;
import com.notshahrad.ecommerce.entity.OrderItem;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Objects;

public record SaleTotals(BigDecimal subtotal, BigDecimal shippingAmount, BigDecimal taxPercentage,
                         BigDecimal taxAmount, BigDecimal totalPrice) {
    public static BigDecimal money(BigDecimal value) {
        return Objects.requireNonNullElse(value, BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
    }

    public static SaleTotals calculate(BigDecimal subtotal, BigDecimal shipping, BigDecimal percentage) {
        subtotal = money(subtotal);
        shipping = money(shipping);
        percentage = money(percentage);
        BigDecimal tax = money(subtotal.multiply(percentage).movePointLeft(2));
        return new SaleTotals(subtotal, shipping, percentage, tax, subtotal.add(shipping).add(tax));
    }

    public static BigDecimal subtotal(Order order) {
        return money(order.getItems().stream().map(OrderItem::getTotalPrice)
                .filter(Objects::nonNull).reduce(BigDecimal.ZERO, BigDecimal::add));
    }

    public void applyTo(Order order) {
        order.setShippingAmount(shippingAmount);
        order.setTaxPercentage(taxPercentage);
        order.setTaxAmount(taxAmount);
    }
}
