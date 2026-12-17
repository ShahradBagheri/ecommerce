package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.dto.sale.SaleSettingsDto;
import com.notshahrad.ecommerce.dto.sale.SaleTotals;
import com.notshahrad.ecommerce.entity.SaleSettings;
import com.notshahrad.ecommerce.repository.SaleSettingsRepository;
import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import java.util.Optional;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class SaleSettingsServiceTest {
    private final SaleSettingsRepository repository = mock(SaleSettingsRepository.class);
    private final SaleSettingsService service = new SaleSettingsService(repository);

    @Test
    void defaultsAndDisabledSettingsDoNotChargeFees() {
        assertThat(service.calculate(new BigDecimal("19.99"), true).totalPrice()).isEqualByComparingTo("19.99");
        SaleSettings settings = new SaleSettings();
        settings.setShippingAmount(new BigDecimal("5.00"));
        settings.setTaxPercentage(new BigDecimal("20.00"));
        when(repository.findById(1L)).thenReturn(Optional.of(settings));
        assertThat(service.calculate(new BigDecimal("19.99"), true).totalPrice()).isEqualByComparingTo("19.99");
        settings.setShippingEnabled(true);
        settings.setTaxEnabled(true);
        assertThat(service.calculate(BigDecimal.ZERO, false).totalPrice()).isEqualByComparingTo("0.00");
    }

    @Test
    void roundsTaxOnceOnSubtotalExcludingShipping() {
        var totals = SaleTotals.calculate(new BigDecimal("10.05"), new BigDecimal("4.00"), new BigDecimal("10"));
        assertThat(totals.taxAmount()).isEqualByComparingTo("1.01");
        assertThat(totals.totalPrice()).isEqualByComparingTo("15.06");
    }

    @Test
    void persistsSettingsAndRejectsInvalidValues() {
        when(repository.saveAndFlush(any())).thenAnswer(invocation -> invocation.getArgument(0));
        var valid = request("12.34", "7.50");
        assertThat(service.update(valid)).isEqualTo(valid);
        for (var invalid : new SaleSettingsDto[]{request("-1", "5"), request("1.001", "5"),
                request("1", "100.01"), request("1", "-0.01"), request("1", "0.001")}) {
            assertThatThrownBy(() -> service.update(invalid)).isInstanceOf(IllegalArgumentException.class);
        }
        verify(repository, times(1)).saveAndFlush(any());
    }

    private SaleSettingsDto request(String amount, String rate) {
        return new SaleSettingsDto(new SaleSettingsDto.Shipping(true, new BigDecimal(amount)),
                new SaleSettingsDto.Tax(true, new BigDecimal(rate)));
    }
}
