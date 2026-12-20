package com.notshahrad.ecommerce.dto.order;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonUnwrapped;
import com.notshahrad.ecommerce.dto.admin.CustomerContact;
import com.notshahrad.ecommerce.dto.sale.PriceAdjustmentResponse;

import java.util.List;

public record AdminOrderResponse(@JsonUnwrapped @JsonIgnoreProperties("adjustments") OrderResponse order,
                                 CustomerContact customer, List<PriceAdjustmentResponse> adjustments) {
    public AdminOrderResponse(OrderResponse order, CustomerContact customer) {
        this(order, customer, order.adjustments().stream().map(PriceAdjustmentResponse::from).toList());
    }
}
