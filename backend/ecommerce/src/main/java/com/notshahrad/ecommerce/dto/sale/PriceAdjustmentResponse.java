package com.notshahrad.ecommerce.dto.sale;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.notshahrad.ecommerce.entity.PriceAdjustment;

import java.math.BigDecimal;

public record PriceAdjustmentResponse(PriceAdjustment.Type type, @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal amount) {
    public static PriceAdjustmentResponse from(PriceAdjustment adjustment) {
        return new PriceAdjustmentResponse(adjustment.getType(), adjustment.getAmount());
    }
}
