package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.dto.sale.SaleSettingsDto;
import com.notshahrad.ecommerce.dto.sale.SaleTotals;
import com.notshahrad.ecommerce.entity.Order;
import com.notshahrad.ecommerce.entity.PriceAdjustment;
import com.notshahrad.ecommerce.entity.SaleSettings;
import com.notshahrad.ecommerce.repository.SaleSettingsRepository;
import org.springframework.stereotype.Service;
import java.math.BigDecimal;
import java.util.List;

@Service
public class SaleSettingsService {
    private final SaleSettingsRepository repository;

    public SaleSettingsService(SaleSettingsRepository repository) {
        this.repository = repository;
    }

    public SaleSettingsDto load() {
        return toDto(repository.findById(1L).orElseGet(SaleSettings::new));
    }

    public SaleSettingsDto update(SaleSettingsDto request) {
        if (request == null || request.shipping() == null || request.tax() == null
                || request.shipping().enabled() == null || request.tax().enabled() == null) {
            throw new IllegalArgumentException("Shipping and tax settings are required");
        }
        validate(request.shipping().amount(), new BigDecimal("99999999999999999.99"), "Shipping amount");
        validate(request.tax().percentage(), BigDecimal.valueOf(100), "Tax percentage");
        SaleSettings settings = new SaleSettings();
        settings.setShippingEnabled(request.shipping().enabled());
        settings.setShippingAmount(request.shipping().amount());
        settings.setTaxEnabled(request.tax().enabled());
        settings.setTaxPercentage(request.tax().percentage());
        return toDto(repository.saveAndFlush(settings));
    }

    public SaleTotals calculate(BigDecimal subtotal, boolean hasItems) {
        return calculate(subtotal, hasItems, List.of());
    }

    public SaleTotals calculate(Order order) {
        return calculate(SaleTotals.subtotal(order), !order.getItems().isEmpty(), order.getAdjustments());
    }

    private SaleTotals calculate(BigDecimal subtotal, boolean hasItems, List<PriceAdjustment> adjustments) {
        SaleSettingsDto settings = load();
        return SaleTotals.calculate(subtotal,
                hasItems && settings.shipping().enabled() ? settings.shipping().amount() : null,
                hasItems && settings.tax().enabled() ? settings.tax().percentage() : null, adjustments);
    }

    private void validate(BigDecimal value, BigDecimal maximum, String label) {
        if (value == null || value.signum() < 0 || value.compareTo(maximum) > 0
                || value.stripTrailingZeros().scale() > 2) {
            throw new IllegalArgumentException(label + " must be between 0 and " + maximum + " with at most two decimal places");
        }
    }

    private SaleSettingsDto toDto(SaleSettings settings) {
        return new SaleSettingsDto(new SaleSettingsDto.Shipping(settings.isShippingEnabled(), settings.getShippingAmount()),
                new SaleSettingsDto.Tax(settings.isTaxEnabled(), settings.getTaxPercentage()));
    }
}
