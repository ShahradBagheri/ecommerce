package com.notshahrad.ecommerce.controller.admin;

import com.notshahrad.ecommerce.dto.order.OrderItemRequest;
import com.notshahrad.ecommerce.dto.order.OrderMapper;
import com.notshahrad.ecommerce.dto.order.OrderRequest;
import com.notshahrad.ecommerce.dto.order.AdminOrderResponse;
import com.notshahrad.ecommerce.dto.admin.CustomerContact;
import com.notshahrad.ecommerce.dto.sale.PriceAdjustmentRequest;
import com.notshahrad.ecommerce.entity.Order;
import com.notshahrad.ecommerce.entity.OrderItem;
import com.notshahrad.ecommerce.entity.ProductVariant;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.enums.OrderStatus;
import com.notshahrad.ecommerce.service.OrderItemService;
import com.notshahrad.ecommerce.service.InvoiceService;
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
    private final InvoiceService invoiceService;

    @Autowired
    public AdminOrderController(OrderService orderService,
                                OrderItemService orderItemService,
                                UserService userService,
                                ProductVariantService productVariantService,
                                OrderMapper orderMapper, BetaPaymentService payments, OrderRepository orders,
                                AdminDelete adminDelete, InvoiceService invoiceService) {
        this.adminDelete = adminDelete;
        this.payments = payments;
        this.orders = orders;
        this.orderService = orderService;
        this.orderItemService = orderItemService;
        this.userService = userService;
        this.productVariantService = productVariantService;
        this.orderMapper = orderMapper;
        this.invoiceService = invoiceService;
    }

    @GetMapping("/all")
    public ResponseEntity<List<AdminOrderResponse>> findAll() {
        List<AdminOrderResponse> orders = orderService.findAll().stream()
                .map(this::response)
                .collect(Collectors.toList());
        return ResponseEntity.ok().body(orders);
    }

    @GetMapping("/{id}")
    public ResponseEntity<AdminOrderResponse> getById(@PathVariable Long id) {
        Order order = orderService.findById(id).orElseThrow(() -> new IllegalArgumentException("Order not found"));
        return ResponseEntity.ok(response(order));
    }

    @PostMapping("/save")
    @Transactional
    public ResponseEntity<AdminOrderResponse> saveOrder(@RequestBody OrderRequest request) {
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

        applyAdjustments(order, request);
        Order saved = orderService.save(order);
        saved.getItems().forEach(orderItemService::save);

        return ResponseEntity.ok(response(saved));
    }

    @PutMapping("/update")
    @Transactional
    public ResponseEntity<AdminOrderResponse> updateOrder(@RequestBody OrderRequest request,
                                                     @RequestParam Long id) {
        Order existing = orders.findLockedById(id)
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));

        Long userId = request.userId();
        if (userId == null) {
            userId = getCurrentUserId();
        }
        
        User user = userService.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        if (existing.getPaymentStatus() != null) throw new IllegalArgumentException("Checkout orders cannot be edited");
        invoiceService.preserveLegacyAdjustments(existing);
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

        applyAdjustments(existing, request);
        Order updated = orderService.update(existing);
        existing.getItems().forEach(orderItemService::save);

        return ResponseEntity.ok(response(updated));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteOrder(@PathVariable Long id) {
        Order order = orderService.findById(id).orElseThrow(() -> new IllegalArgumentException("Order not found"));
        if (order.getPaymentStatus() != null) throw new IllegalArgumentException("Checkout orders cannot be deleted");
        adminDelete.run(AdminDelete.RecordType.ORDER, id, () -> orderService.deleteById(id));
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }

    @PutMapping("/{id}/cancel")
    public ResponseEntity<AdminOrderResponse> cancelOrder(@PathVariable Long id) {
        return ResponseEntity.ok(response(payments.cancelByAdmin(id)));
    }

    @Transactional
    @PutMapping("/{id}/next-status")
    public ResponseEntity<AdminOrderResponse> nextOrderStatus(@PathVariable Long id) {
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
            return ResponseEntity.ok(response(updated));
        } else {
            return ResponseEntity.badRequest().build(); // No next status available
        }
    }

    private void applyAdjustments(Order order, OrderRequest request) {
        if (request.adjustments() != null) {
            var adjustments = PriceAdjustmentRequest.toAdjustments(request.adjustments());
            order.getAdjustments().clear();
            order.getAdjustments().addAll(adjustments);
            order.setFixedAdjustments(true);
        }
    }

    private AdminOrderResponse response(Order order) {
        return new AdminOrderResponse(orderMapper.toOrderResponse(order), CustomerContact.from(order.getUser()));
    }

    private Long getCurrentUserId() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userService.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("Authenticated user not found"));
        return user.getId();
    }
}
