package com.notshahrad.ecommerce.controller.admin;

import com.notshahrad.ecommerce.dto.order.OrderItemRequest;
import com.notshahrad.ecommerce.dto.order.OrderMapper;
import com.notshahrad.ecommerce.dto.order.OrderRequest;
import com.notshahrad.ecommerce.dto.order.OrderResponse;
import com.notshahrad.ecommerce.entity.Order;
import com.notshahrad.ecommerce.entity.OrderItem;
import com.notshahrad.ecommerce.entity.ProductVariant;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.enums.OrderStatus;
import com.notshahrad.ecommerce.service.OrderItemService;
import com.notshahrad.ecommerce.service.OrderService;
import com.notshahrad.ecommerce.service.ProductVariantService;
import com.notshahrad.ecommerce.service.UserService;
import com.notshahrad.ecommerce.service.impl.BetaPaymentService;
import com.notshahrad.ecommerce.enums.PaymentStatus;
import org.springframework.transaction.annotation.Transactional;
import com.notshahrad.ecommerce.repository.OrderRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@PreAuthorize("hasRole('ADMIN')")
@RequestMapping("/admin/order")
public class AdminOrderController {

    private final OrderService orderService;
    private final OrderItemService orderItemService;
    private final UserService userService;
    private final ProductVariantService productVariantService;
    private final OrderMapper orderMapper;

    private final BetaPaymentService payments;
    private final OrderRepository orders;
    private final AdminDelete adminDelete;

    @Autowired
    public AdminOrderController(OrderService orderService,
                                OrderItemService orderItemService,
                                UserService userService,
                                ProductVariantService productVariantService,
                                OrderMapper orderMapper, BetaPaymentService payments, OrderRepository orders, AdminDelete adminDelete) {
        this.adminDelete = adminDelete;
        this.payments = payments;
        this.orders = orders;
        this.orderService = orderService;
        this.orderItemService = orderItemService;
        this.userService = userService;
        this.productVariantService = productVariantService;
        this.orderMapper = orderMapper;
    }

    @GetMapping("/all")
    public ResponseEntity<List<OrderResponse>> findAll() {
        List<OrderResponse> orders = orderService.findAll().stream()
                .map(orderMapper::toOrderResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok().body(orders);
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrderResponse> getById(@PathVariable Long id) {
        Order order = orderService.findById(id).orElseThrow(() -> new IllegalArgumentException("Order not found"));
        return ResponseEntity.ok().body(orderMapper.toOrderResponse(order));
    }

    @PostMapping("/save")
    public ResponseEntity<OrderResponse> saveOrder(@RequestBody OrderRequest request) {
        Long userId = request.userId();
        if (userId == null) {
            userId = getCurrentUserId();
        }
        
        User user = userService.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        Order order = orderMapper.toOrder(request);
        order.setUser(user);
        order.setOrderDate(LocalDateTime.now());

        for (OrderItemRequest itemReq : request.items()) {
            ProductVariant variant = productVariantService.findById(itemReq.productVariantId())
                    .orElseThrow(() -> new IllegalArgumentException("ProductVariant not found"));

            OrderItem item = orderMapper.toOrderItem(itemReq);
            item.setProductVariant(variant);
            item.setOrder(order);
            item.setUnitPrice(new BigDecimal(itemReq.unitPrice()));
            item.setTotalPrice(item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity())));
            order.getItems().add(item);
        }

        Order saved = orderService.save(order);
        saved.getItems().forEach(orderItemService::save);

        return ResponseEntity.ok().body(orderMapper.toOrderResponse(saved));
    }

    @PutMapping("/update")
    public ResponseEntity<OrderResponse> updateOrder(@RequestBody OrderRequest request,
                                                     @RequestParam Long id) {
        Order existing = orderService.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));

        Long userId = request.userId();
        if (userId == null) {
            userId = getCurrentUserId();
        }
        
        User user = userService.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        if (existing.getPaymentStatus() != null) throw new IllegalArgumentException("Checkout orders cannot be edited");
        existing.setUser(user);
        existing.setStatus(request.status());

        // We keep existing orderDate and refresh items.
        existing.getItems().clear();
        
        for (OrderItemRequest itemReq : request.items()) {
            ProductVariant variant = productVariantService.findById(itemReq.productVariantId())
                    .orElseThrow(() -> new IllegalArgumentException("ProductVariant not found"));

            OrderItem item = orderMapper.toOrderItem(itemReq);
            item.setProductVariant(variant);
            item.setOrder(existing);
            item.setUnitPrice(new BigDecimal(itemReq.unitPrice()));
            item.setTotalPrice(item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity())));
            existing.getItems().add(item);
        }

        Order updated = orderService.update(existing);
        existing.getItems().forEach(orderItemService::save);

        return ResponseEntity.ok().body(orderMapper.toOrderResponse(updated));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteOrder(@PathVariable Long id) {
        Order order = orderService.findById(id).orElseThrow(() -> new IllegalArgumentException("Order not found"));
        if (order.getPaymentStatus() != null) throw new IllegalArgumentException("Checkout orders cannot be deleted");
        adminDelete.run(AdminDelete.RecordType.ORDER, id, () -> orderService.deleteById(id));
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }

    @PutMapping("/{id}/cancel")
    public ResponseEntity<OrderResponse> cancelOrder(@PathVariable Long id) {
        return ResponseEntity.ok(orderMapper.toOrderResponse(payments.cancelByAdmin(id)));
    }

    @Transactional
    @PutMapping("/{id}/next-status")
    public ResponseEntity<OrderResponse> nextOrderStatus(@PathVariable Long id) {
        Order order = orders.findLockedById(id).orElseThrow(() -> new IllegalArgumentException("Order not found"));
        if (order.getPaymentStatus() != null && order.getPaymentStatus() != PaymentStatus.PAID) {
            throw new IllegalArgumentException("Payment is required before fulfillment");
        }

        OrderStatus currentStatus = order.getStatus();
        OrderStatus nextStatus = switch (currentStatus) {
            case PENDING -> OrderStatus.CONFIRMED;
            case CONFIRMED -> OrderStatus.SHIPPED;
            case SHIPPED -> OrderStatus.DELIVERED;
            case DELIVERED, CANCELLED -> currentStatus; // No next status for delivered or cancelled
        };

        if (nextStatus != currentStatus) {
            order.setStatus(nextStatus);
            Order updated = orderService.save(order);
            return ResponseEntity.ok().body(orderMapper.toOrderResponse(updated));
        } else {
            return ResponseEntity.badRequest().build(); // No next status available
        }
    }

    private Long getCurrentUserId() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userService.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("Authenticated user not found"));
        return user.getId();
    }
}