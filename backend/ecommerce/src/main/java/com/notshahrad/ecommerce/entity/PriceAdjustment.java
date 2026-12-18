package com.notshahrad.ecommerce.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Objects;

@Embeddable
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PriceAdjustment {
    public enum Type { DELIVERY_FEE, TAX, DISCOUNT }

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Type type;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal amount;

    public PriceAdjustment(Type type, BigDecimal amount) {
        this.type = Objects.requireNonNull(type);
        Objects.requireNonNull(amount);
        if (type == Type.DISCOUNT && amount.signum() > 0) {
            throw new IllegalArgumentException("Discounts must be deductions");
        }
        this.amount = amount.setScale(2, RoundingMode.HALF_UP);
    }
}
