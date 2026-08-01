package com.notshahrad.ecommerce.dto.order;

import com.notshahrad.ecommerce.entity.Order;
import com.notshahrad.ecommerce.entity.OrderItem;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.factory.Mappers;

import java.math.BigDecimal;

@Mapper(componentModel = "spring")
public interface OrderMapper {

    OrderMapper INSTANCE = Mappers.getMapper(OrderMapper.class);

    @Mapping(target = "user.id", source = "userId")
    @Mapping(target = "orderDate", expression = "java(java.time.LocalDateTime.now())")
    @Mapping(target = "items", ignore = true)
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
    @Mapping(target = "totalPrice", expression = "java(totalPrice(order))")
    @Mapping(target = "items", source = "items")
    OrderResponse toOrderResponse(Order order);

    default BigDecimal totalPrice(Order order) {
        if (order == null || order.getItems() == null) {
            return BigDecimal.ZERO;
        }

        return order.getItems().stream()
                .map(OrderItem::getTotalPrice)
                .filter(total -> total != null)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
