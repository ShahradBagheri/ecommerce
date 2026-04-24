package com.notshahrad.ecommerce.controller.admin;

import com.notshahrad.ecommerce.dto.invoice.InvoiceItemRequest;
import com.notshahrad.ecommerce.dto.invoice.InvoiceMapper;
import com.notshahrad.ecommerce.dto.invoice.InvoiceRequest;
import com.notshahrad.ecommerce.dto.invoice.InvoiceResponse;
import com.notshahrad.ecommerce.entity.Invoice;
import com.notshahrad.ecommerce.entity.InvoiceItem;
import com.notshahrad.ecommerce.entity.Order;
import com.notshahrad.ecommerce.entity.ProductVariant;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.enums.InvoiceStatus;
import com.notshahrad.ecommerce.service.InvoiceItemService;
import com.notshahrad.ecommerce.service.InvoiceService;
import com.notshahrad.ecommerce.service.OrderService;
import com.notshahrad.ecommerce.service.ProductVariantService;
import com.notshahrad.ecommerce.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@PreAuthorize("hasRole('ADMIN')")
@RequestMapping("/admin/invoice")
public class AdminInvoiceController {

    private final InvoiceService invoiceService;
    private final InvoiceItemService invoiceItemService;
    private final OrderService orderService;
    private final UserService userService;
    private final ProductVariantService productVariantService;
    private final InvoiceMapper invoiceMapper;

    @Autowired
    public AdminInvoiceController(InvoiceService invoiceService,
                                  InvoiceItemService invoiceItemService,
                                  OrderService orderService,
                                  UserService userService,
                                  ProductVariantService productVariantService,
                                  InvoiceMapper invoiceMapper) {
        this.invoiceService = invoiceService;
        this.invoiceItemService = invoiceItemService;
        this.orderService = orderService;
        this.userService = userService;
        this.productVariantService = productVariantService;
        this.invoiceMapper = invoiceMapper;
    }

    @GetMapping("/all")
    public ResponseEntity<List<InvoiceResponse>> findAll() {
        List<InvoiceResponse> invoices = invoiceService.findAll().stream()
                .map(invoiceMapper::toInvoiceResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok().body(invoices);
    }

    @GetMapping("/{id}")
    public ResponseEntity<InvoiceResponse> getById(@PathVariable Long id) {
        Invoice invoice = invoiceService.findById(id).orElseThrow(() -> new IllegalArgumentException("Invoice not found"));
        return ResponseEntity.ok().body(invoiceMapper.toInvoiceResponse(invoice));
    }

    @PostMapping("/save")
    public ResponseEntity<InvoiceResponse> saveInvoice(@RequestBody InvoiceRequest request) {
        Long userId = request.userId();
        if (userId == null) {
            userId = getCurrentUserId();
        }
        
        User user = userService.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        Order order = orderService.findById(request.orderId())
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));

        Invoice invoice = invoiceMapper.toInvoice(request);
        invoice.setUser(user);
        invoice.setOrder(order);
        invoice.setInvoiceDate(LocalDateTime.now());

        DateTimeFormatter formatter = DateTimeFormatter.ISO_DATE_TIME;
        invoice.setDueDate(LocalDateTime.parse(request.dueDate(), formatter));

        for (InvoiceItemRequest itemReq : request.items()) {
            ProductVariant variant = productVariantService.findById(itemReq.productVariantId())
                    .orElseThrow(() -> new IllegalArgumentException("ProductVariant not found"));

            InvoiceItem item = invoiceMapper.toInvoiceItem(itemReq);
            item.setInvoice(invoice);
            item.setProductVariant(variant);
            item.setUnitPrice(new BigDecimal(itemReq.unitPrice()));
            item.setTotalPrice(item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity())));
            invoice.getItems().add(item);
        }


        Invoice saved = invoiceService.save(invoice);
        saved.getItems().forEach(invoiceItemService::save);

        return ResponseEntity.ok().body(invoiceMapper.toInvoiceResponse(saved));
    }

    @PutMapping("/update")
    public ResponseEntity<InvoiceResponse> updateInvoice(@RequestBody InvoiceRequest request,
                                                         @RequestParam Long id) {
        Invoice existing = invoiceService.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Invoice not found"));

        Long userId = request.userId();
        if (userId == null) {
            userId = getCurrentUserId();
        }
        
        User user = userService.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        Order order = orderService.findById(request.orderId())
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));

        existing.setUser(user);
        existing.setOrder(order);
        existing.setStatus(request.status());
        existing.getItems().clear();

        DateTimeFormatter formatter = DateTimeFormatter.ISO_DATE_TIME;
        existing.setDueDate(LocalDateTime.parse(request.dueDate(), formatter));


        for (InvoiceItemRequest itemReq : request.items()) {
            ProductVariant variant = productVariantService.findById(itemReq.productVariantId())
                    .orElseThrow(() -> new IllegalArgumentException("ProductVariant not found"));

            InvoiceItem item = invoiceMapper.toInvoiceItem(itemReq);
            item.setInvoice(existing);
            item.setProductVariant(variant);
            item.setUnitPrice(new BigDecimal(itemReq.unitPrice()));
            item.setTotalPrice(item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity())));
            existing.getItems().add(item);
        }

        Invoice updated = invoiceService.update(existing);
        existing.getItems().forEach(invoiceItemService::save);

        return ResponseEntity.ok().body(invoiceMapper.toInvoiceResponse(updated));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteInvoice(@PathVariable Long id) {
        invoiceService.deleteById(id);
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }

    @PutMapping("/{id}/cancel")
    public ResponseEntity<InvoiceResponse> cancelInvoice(@PathVariable Long id) {
        Invoice invoice = invoiceService.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Invoice not found"));

        invoice.setStatus(InvoiceStatus.CANCELLED);
        Invoice updated = invoiceService.save(invoice);

        return ResponseEntity.ok().body(invoiceMapper.toInvoiceResponse(updated));
    }

    private Long getCurrentUserId() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userService.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("Authenticated user not found"));
        return user.getId();
    }
}
