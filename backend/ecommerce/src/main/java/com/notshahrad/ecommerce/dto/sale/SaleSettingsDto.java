package com.notshahrad.ecommerce.dto.sale;

import java.math.BigDecimal;

public record SaleSettingsDto(Shipping shipping, Tax tax) {
    public record Shipping(Boolean enabled, BigDecimal amount) {}
    public record Tax(Boolean enabled, BigDecimal percentage) {}
}
