package com.notshahrad.ecommerce.dto.order;

import com.notshahrad.ecommerce.entity.Order;
import com.notshahrad.ecommerce.dto.sale.SaleTotals;
import com.notshahrad.ecommerce.entity.OrderItem;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.factory.Mappers;

import java.math.BigDecimal;

@Mapper(componentModel = "spring", imports = SaleTotals.class)
public interface OrderMapper {

    OrderMapper INSTANCE = Mappers.getMapper(OrderMapper.class);

    @Mapping(target = "user.id", source = "userId")
    @Mapping(target = "orderDate", expression = "java(java.time.LocalDateTime.now())")
    @Mapping(target = "shippingAmount", ignore = true)
    @Mapping(target = "taxPercentage", ignore = true)
    @Mapping(target = "taxAmount", ignore = true)
    @Mapping(target = "adjustments", ignore = true)
    @Mapping(target = "fixedAdjustments", ignore = true)
    @Mapping(target = "deliveryLatitude", ignore = true)
    @Mapping(target = "deliveryLongitude", ignore = true)
    @Mapping(target = "deliveryDate", ignore = true)
    @Mapping(target = "deliveryStart", ignore = true)
    @Mapping(target = "deliveryEnd", ignore = true)
    @Mapping(target = "deliveryTimezone", ignore = true)
    @Mapping(target = "items", ignore = true)
    @Mapping(target = "simulatedPaymentTotal", ignore = true)
    @Mapping(target = "paymentStatus", ignore = true)
    @Mapping(target = "paymentExpiresAt", ignore = true)
    @Mapping(target = "stockHolds", ignore = true)
    Order toOrder(OrderRequest orderRequest);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "order", ignore = true)
    @Mapping(target = "productVariant", ignore = true)
    OrderItem toOrderItem(OrderItemRequest itemRequest);

    @Mapping(target = "id", source = "id")
    @Mapping(target = "productVariantId", source = "productVariant.id")
    @Mapping(target = "quantity", source = "quantity")
    @Mapping(target = "unitPrice", source = "unitPrice")
    OrderItemResponse toOrderItemResponse(OrderItem orderItem);

    @Mapping(target = "id", source = "id")
    @Mapping(target = "orderNumber", source = "orderNumber")
    @Mapping(target = "userId", source = "user.id")
    @Mapping(target = "orderDate", source = "orderDate")
    @Mapping(target = "status", source = "status")
    @Mapping(target = "subtotal", expression = "java(SaleTotals.subtotal(order))")
    @Mapping(target = "shippingAmount", expression = "java(SaleTotals.money(order.getShippingAmount()))")
    @Mapping(target = "taxPercentage", expression = "java(SaleTotals.money(order.getTaxPercentage()))")
    @Mapping(target = "taxAmount", expression = "java(SaleTotals.money(order.getTaxAmount()))")
    @Mapping(target = "totalPrice", expression = "java(totalPrice(order))")
    @Mapping(target = "adjustments", expression = "java(SaleTotals.adjustmentsFor(order))")
    @Mapping(target = "items", source = "items")
    OrderResponse toOrderResponse(Order order);

    default BigDecimal totalPrice(Order order) {
        if (order == null || order.getItems() == null) {
            return BigDecimal.ZERO;
        }

        return SaleTotals.total(SaleTotals.subtotal(order), SaleTotals.adjustmentsFor(order));
    }
}
