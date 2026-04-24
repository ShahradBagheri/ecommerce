package com.notshahrad.ecommerce.dto.order;

import com.notshahrad.ecommerce.entity.Order;
import com.notshahrad.ecommerce.entity.OrderItem;
import com.notshahrad.ecommerce.entity.ProductVariant;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.enums.OrderStatus;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-04-10T15:02:41+0330",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 24.0.2 (Eclipse Adoptium)"
)
@Component
public class OrderMapperImpl implements OrderMapper {

    @Override
    public Order toOrder(OrderRequest orderRequest) {
        if ( orderRequest == null ) {
            return null;
        }

        Order order = new Order();

        order.setUser( orderRequestToUser( orderRequest ) );
        order.setStatus( orderRequest.status() );

        order.setOrderDate( java.time.LocalDateTime.now() );

        return order;
    }

    @Override
    public OrderItem toOrderItem(OrderItemRequest itemRequest) {
        if ( itemRequest == null ) {
            return null;
        }

        OrderItem orderItem = new OrderItem();

        orderItem.setQuantity( itemRequest.quantity() );
        if ( itemRequest.unitPrice() != null ) {
            orderItem.setUnitPrice( new BigDecimal( itemRequest.unitPrice() ) );
        }

        return orderItem;
    }

    @Override
    public OrderItemResponse toOrderItemResponse(OrderItem orderItem) {
        if ( orderItem == null ) {
            return null;
        }

        Long id = null;
        Long productVariantId = null;
        Long quantity = null;
        BigDecimal unitPrice = null;
        BigDecimal totalPrice = null;

        id = orderItem.getId();
        productVariantId = orderItemProductVariantId( orderItem );
        quantity = orderItem.getQuantity();
        unitPrice = orderItem.getUnitPrice();
        totalPrice = orderItem.getTotalPrice();

        OrderItemResponse orderItemResponse = new OrderItemResponse( id, productVariantId, quantity, unitPrice, totalPrice );

        return orderItemResponse;
    }

    @Override
    public OrderResponse toOrderResponse(Order order) {
        if ( order == null ) {
            return null;
        }

        Long id = null;
        Long userId = null;
        LocalDateTime orderDate = null;
        OrderStatus status = null;
        List<OrderItemResponse> items = null;

        id = order.getId();
        userId = orderUserId( order );
        orderDate = order.getOrderDate();
        status = order.getStatus();
        items = orderItemListToOrderItemResponseList( order.getItems() );

        OrderResponse orderResponse = new OrderResponse( id, userId, orderDate, status, items );

        return orderResponse;
    }

    protected User orderRequestToUser(OrderRequest orderRequest) {
        if ( orderRequest == null ) {
            return null;
        }

        User user = new User();

        user.setId( orderRequest.userId() );

        return user;
    }

    private Long orderItemProductVariantId(OrderItem orderItem) {
        if ( orderItem == null ) {
            return null;
        }
        ProductVariant productVariant = orderItem.getProductVariant();
        if ( productVariant == null ) {
            return null;
        }
        Long id = productVariant.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private Long orderUserId(Order order) {
        if ( order == null ) {
            return null;
        }
        User user = order.getUser();
        if ( user == null ) {
            return null;
        }
        Long id = user.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    protected List<OrderItemResponse> orderItemListToOrderItemResponseList(List<OrderItem> list) {
        if ( list == null ) {
            return null;
        }

        List<OrderItemResponse> list1 = new ArrayList<OrderItemResponse>( list.size() );
        for ( OrderItem orderItem : list ) {
            list1.add( toOrderItemResponse( orderItem ) );
        }

        return list1;
    }
}
