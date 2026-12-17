package com.notshahrad.ecommerce.controller.admin;

import com.notshahrad.ecommerce.dto.order.OrderItemResponse;
import com.notshahrad.ecommerce.dto.order.OrderMapper;
import com.notshahrad.ecommerce.entity.OrderItem;
import com.notshahrad.ecommerce.entity.ProductVariant;
import com.notshahrad.ecommerce.entity.Order;
import com.notshahrad.ecommerce.service.OrderItemService;
import com.notshahrad.ecommerce.service.OrderService;
import com.notshahrad.ecommerce.service.ProductVariantService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@PreAuthorize("hasRole('ADMIN')")
@RequestMapping("/admin/order-item")
public class AdminOrderItemController {

    private final OrderItemService orderItemService;
    private final OrderService orderService;
    private final ProductVariantService productVariantService;
    private final OrderMapper orderMapper;

    @Autowired
    public AdminOrderItemController(OrderItemService orderItemService,
                                    OrderService orderService,
                                    ProductVariantService productVariantService,
                                    OrderMapper orderMapper) {
        this.orderItemService = orderItemService;
        this.orderService = orderService;
        this.productVariantService = productVariantService;
        this.orderMapper = orderMapper;
    }

    @GetMapping("/all")
    public ResponseEntity<List<OrderItemResponse>> getAll() {
        List<OrderItemResponse> response = orderItemService.findAll().stream()
                .map(orderMapper::toOrderItemResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrderItemResponse> getById(@PathVariable Long id) {
        OrderItem item = orderItemService.findById(id).orElseThrow(() -> new IllegalArgumentException("OrderItem not found"));
        return ResponseEntity.ok(orderMapper.toOrderItemResponse(item));
    }

    @PostMapping("/save")
    @Transactional
    public ResponseEntity<OrderItemResponse> save(@RequestParam Long orderId,
                                                  @RequestParam Long productVariantId,
                                                  @RequestParam Long quantity,
                                                  @RequestParam String unitPrice) {
        Order order = orderService.findById(orderId).orElseThrow(() -> new IllegalArgumentException("Order not found"));
        ProductVariant variant = productVariantService.findById(productVariantId)
                .orElseThrow(() -> new IllegalArgumentException("ProductVariant not found"));

        OrderItem item = new OrderItem();
        item.setOrder(order);
        item.setProductVariant(variant);
        item.setQuantity(quantity);
        item.setUnitPrice(new BigDecimal(unitPrice));
        item.setTotalPrice(item.getUnitPrice().multiply(BigDecimal.valueOf(quantity)));

        order.getItems().add(item);
        OrderItem saved = orderItemService.save(item);
        orderService.update(order);
        return ResponseEntity.ok(orderMapper.toOrderItemResponse(saved));
    }

    @PutMapping("/update/{id}")
    @Transactional
    public ResponseEntity<OrderItemResponse> update(@PathVariable Long id,
                                                    @RequestParam Long quantity,
                                                    @RequestParam String unitPrice) {
        OrderItem existing = orderItemService.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("OrderItem not found"));
        existing.setQuantity(quantity);
        existing.setUnitPrice(new BigDecimal(unitPrice));
        existing.setTotalPrice(existing.getUnitPrice().multiply(BigDecimal.valueOf(quantity)));

        OrderItem updated = orderItemService.update(existing);
        orderService.update(existing.getOrder());
        return ResponseEntity.ok(orderMapper.toOrderItemResponse(updated));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        OrderItem item = orderItemService.findById(id).orElseThrow(() -> new IllegalArgumentException("OrderItem not found"));
        Order order = item.getOrder();
        order.getItems().removeIf(line -> id.equals(line.getId()));
        orderService.update(order);
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }
}
