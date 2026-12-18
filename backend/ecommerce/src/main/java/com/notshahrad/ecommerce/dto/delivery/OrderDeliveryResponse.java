package com.notshahrad.ecommerce.dto.delivery;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

public record OrderDeliveryResponse(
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
        String deliveryTimezone
) {}
