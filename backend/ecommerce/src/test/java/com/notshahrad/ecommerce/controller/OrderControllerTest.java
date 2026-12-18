package com.notshahrad.ecommerce.controller;

import com.notshahrad.ecommerce.dto.order.OrderMapper;
import com.notshahrad.ecommerce.dto.order.OrderResponse;
import com.notshahrad.ecommerce.entity.Order;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.enums.OrderStatus;
import com.notshahrad.ecommerce.service.OrderService;
import com.notshahrad.ecommerce.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;

import java.math.BigDecimal;
import java.security.Principal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class OrderControllerTest {

    private OrderService orderService;
    private UserService userService;
    private OrderMapper orderMapper;
    private OrderController orderController;

    @BeforeEach
    void setUp() {
        orderService = mock(OrderService.class);
        userService = mock(UserService.class);
        orderMapper = mock(OrderMapper.class);
        orderController = new OrderController(orderService, userService, orderMapper, mock(com.notshahrad.ecommerce.service.impl.BetaPaymentService.class));
    }

    @Test
    void getMyOrdersReturnsMappedOrdersForAuthenticatedUser() {
        User user = new User();
        user.setId(1L);
        user.setUsername("alice");

        Order order = new Order();
        order.setId(10L);
        order.setOrderNumber("ORD-123");
        order.setStatus(OrderStatus.PENDING);
        order.setOrderDate(LocalDateTime.now());

        Principal principal = new UsernamePasswordAuthenticationToken("alice", "password");
        when(userService.findByUsername("alice")).thenReturn(Optional.of(user));
        when(orderService.findByUser(user)).thenReturn(List.of(order));
        when(orderMapper.toOrderResponse(order)).thenReturn(new OrderResponse(
                10L,
                "ORD-123",
                1L,
                LocalDateTime.now(),
                OrderStatus.PENDING, null, null, null,
                BigDecimal.TEN,
                BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO,
                BigDecimal.TEN,
                List.of(),
                null, null, null, null, null, null, null, null, null, null, null,
                List.of()
        ));

        ResponseEntity<List<OrderResponse>> response = orderController.getMyOrders(principal);

        assertEquals(200, response.getStatusCode().value());
        assertEquals(1, response.getBody().size());
        assertEquals("ORD-123", response.getBody().get(0).orderNumber());
    }
}
