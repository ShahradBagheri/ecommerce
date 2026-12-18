package com.notshahrad.ecommerce.controller;

import com.notshahrad.ecommerce.dto.order.OrderMapper;
import com.notshahrad.ecommerce.dto.order.OrderResponse;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.service.OrderService;
import com.notshahrad.ecommerce.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import com.notshahrad.ecommerce.service.impl.BetaPaymentService;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/order")
public class OrderController {

    private final OrderService orderService;
    private final UserService userService;
    private final OrderMapper orderMapper;

    private final BetaPaymentService payments;

    public OrderController(OrderService orderService, UserService userService, OrderMapper orderMapper, BetaPaymentService payments) {
        this.payments = payments;
        this.orderService = orderService;
        this.userService = userService;
        this.orderMapper = orderMapper;
    }

    @PostMapping("/me/{id}/beta-payment/{action}")
    public OrderResponse payment(@PathVariable Long id, @PathVariable BetaPaymentService.Action action, Principal principal) {
        return orderMapper.toOrderResponse(payments.act(id, getAuthenticatedUser(principal).getId(), action));
    }

    @GetMapping("/me")
    public ResponseEntity<List<OrderResponse>> getMyOrders(Principal principal) {
        User user = getAuthenticatedUser(principal);
        List<OrderResponse> orders = orderService.findByUser(user).stream()
                .map(orderMapper::toOrderResponse)
                .toList();
        return ResponseEntity.ok(orders);
    }

    private User getAuthenticatedUser(Principal principal) {
        if (principal == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication is required");
        }

        return userService.findByUsername(principal.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authenticated user not found"));
    }
}
