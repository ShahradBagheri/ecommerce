package com.notshahrad.ecommerce.dto.sale;

import com.notshahrad.ecommerce.entity.Order;
import com.notshahrad.ecommerce.entity.OrderItem;
import com.notshahrad.ecommerce.entity.PriceAdjustment;
import com.notshahrad.ecommerce.entity.PriceAdjustment.Type;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

public record SaleTotals(BigDecimal subtotal, BigDecimal shippingAmount, BigDecimal taxPercentage,
                         BigDecimal taxAmount, BigDecimal totalPrice, List<PriceAdjustment> adjustments) {
    public static BigDecimal money(BigDecimal value) {
        return Objects.requireNonNullElse(value, BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
    }

    public static SaleTotals calculate(BigDecimal subtotal, BigDecimal shipping, BigDecimal percentage) {
        return calculate(subtotal, shipping, percentage, List.of());
    }

    public static SaleTotals calculate(BigDecimal subtotal, BigDecimal shipping, BigDecimal percentage,
                                       List<PriceAdjustment> adjustmentsToCarryForward) {
        subtotal = money(subtotal);
        BigDecimal tax = money(subtotal.multiply(money(percentage)).movePointLeft(2));
        List<PriceAdjustment> adjustments = new ArrayList<>();
        if (shipping != null) {
            adjustments.add(new PriceAdjustment(Type.DELIVERY_FEE, shipping));
        }
        if (percentage != null) {
            adjustments.add(new PriceAdjustment(Type.TAX, tax));
        }
        adjustmentsToCarryForward.stream().filter(line -> line.getType() == Type.DISCOUNT).forEach(adjustments::add);
        return new SaleTotals(subtotal, money(shipping), money(percentage), tax,
                total(subtotal, adjustments), List.copyOf(adjustments));
    }

    public static SaleTotals recalculate(Order order) {
        var adjustments = adjustmentsFor(order);
        var shipping = adjustments.stream().filter(line -> line.getType() == Type.DELIVERY_FEE)
                .findFirst().map(PriceAdjustment::getAmount).orElse(null);
        var percentage = adjustments.stream().anyMatch(line -> line.getType() == Type.TAX)
                ? money(order.getTaxPercentage()) : null;
        return calculate(subtotal(order), shipping, percentage, adjustments);
    }

    public static List<PriceAdjustment> adjustmentsFor(Order order) {
        if (order == null) {
            return List.of();
        }
        List<PriceAdjustment> adjustments = new ArrayList<>(order.getAdjustments());
        // Orders created before adjustment rows existed still have their original charge amounts.
        if (money(order.getShippingAmount()).signum() != 0
                && adjustments.stream().noneMatch(line -> line.getType() == Type.DELIVERY_FEE)) {
            adjustments.add(new PriceAdjustment(Type.DELIVERY_FEE, order.getShippingAmount()));
        }
        if ((money(order.getTaxAmount()).signum() != 0 || money(order.getTaxPercentage()).signum() != 0)
                && adjustments.stream().noneMatch(line -> line.getType() == Type.TAX)) {
            adjustments.add(new PriceAdjustment(Type.TAX, money(order.getTaxAmount())));
        }
        return List.copyOf(adjustments);
    }

    public static BigDecimal total(BigDecimal subtotal, List<PriceAdjustment> adjustments) {
        return adjustments.stream().map(PriceAdjustment::getAmount).reduce(subtotal, BigDecimal::add);
    }

    public static BigDecimal subtotal(Order order) {
        return money(order.getItems().stream().map(OrderItem::getTotalPrice)
                .filter(Objects::nonNull).reduce(BigDecimal.ZERO, BigDecimal::add));
    }

    public void applyTo(Order order) {
        order.setShippingAmount(shippingAmount);
        order.setTaxPercentage(taxPercentage);
        order.setTaxAmount(taxAmount);
        order.getAdjustments().clear();
        order.getAdjustments().addAll(adjustments);
    }
}
