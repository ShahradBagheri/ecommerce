package com.notshahrad.ecommerce.dto.sale;

import com.notshahrad.ecommerce.entity.PriceAdjustment;
import com.notshahrad.ecommerce.entity.PriceAdjustment.Type;

import java.math.BigDecimal;
import java.util.List;

public record PriceAdjustmentRequest(Type type, BigDecimal amount) {
    public static List<PriceAdjustment> toAdjustments(List<PriceAdjustmentRequest> requests) {
        return requests.stream().map(PriceAdjustmentRequest::toAdjustment).toList();
    }

    private static PriceAdjustment toAdjustment(PriceAdjustmentRequest request) {
        if (request == null || request.type() == null || request.amount() == null) {
            throw new IllegalArgumentException("Each adjustment requires a type and amount.");
        }
        BigDecimal amount = request.amount();
        if (amount.abs().compareTo(SaleTotals.MAX_AMOUNT) > 0 || amount.stripTrailingZeros().scale() > 2) {
            throw new IllegalArgumentException("Enter an adjustment amount with at most two decimal places.");
        }
        if (request.type() == Type.DISCOUNT ? amount.signum() > 0 : amount.signum() < 0) {
            throw new IllegalArgumentException("Shipping and tax must be charges. Discounts must be deductions.");
        }
        return new PriceAdjustment(request.type(), amount);
    }
}
