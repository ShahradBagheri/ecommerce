package com.notshahrad.ecommerce.controller.admin;

import com.notshahrad.ecommerce.dto.invoice.InvoiceItemRequest;
import com.notshahrad.ecommerce.dto.invoice.InvoiceMapper;
import com.notshahrad.ecommerce.dto.invoice.InvoiceRequest;
import com.notshahrad.ecommerce.dto.invoice.InvoiceResponse;
import com.notshahrad.ecommerce.dto.sale.PriceAdjustmentRequest;
import com.notshahrad.ecommerce.dto.sale.SaleTotals;
import com.notshahrad.ecommerce.entity.Invoice;
import com.notshahrad.ecommerce.entity.InvoiceItem;
import com.notshahrad.ecommerce.entity.Order;
import com.notshahrad.ecommerce.entity.ProductVariant;
import com.notshahrad.ecommerce.enums.InvoiceStatus;
import com.notshahrad.ecommerce.repository.InvoiceRepository;
import com.notshahrad.ecommerce.service.InvoiceItemService;
import com.notshahrad.ecommerce.service.InvoiceService;
import com.notshahrad.ecommerce.service.OrderService;
import com.notshahrad.ecommerce.service.ProductVariantService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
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
    private final ProductVariantService productVariantService;
    private final InvoiceMapper invoiceMapper;
    private final InvoiceRepository invoices;

    @Autowired
    public AdminInvoiceController(InvoiceService invoiceService,
                                  InvoiceItemService invoiceItemService,
                                  OrderService orderService,
                                  ProductVariantService productVariantService,
                                  InvoiceMapper invoiceMapper, InvoiceRepository invoices) {
        this.invoiceService = invoiceService;
        this.invoiceItemService = invoiceItemService;
        this.orderService = orderService;
        this.productVariantService = productVariantService;
        this.invoiceMapper = invoiceMapper;
        this.invoices = invoices;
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
    @Transactional
    public ResponseEntity<InvoiceResponse> saveInvoice(@RequestBody InvoiceRequest request) {
        Order order = invoiceOrder(request.orderId());

        Invoice invoice = invoiceMapper.toInvoice(request);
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


        applyAdjustments(invoice, request);
        Invoice saved = invoiceService.save(invoice);
        saved.getItems().forEach(invoiceItemService::save);

        return ResponseEntity.ok().body(invoiceMapper.toInvoiceResponse(saved));
    }

    @PutMapping("/update")
    @Transactional
    public ResponseEntity<InvoiceResponse> updateInvoice(@RequestBody InvoiceRequest request,
                                                         @RequestParam Long id) {
        Invoice existing = invoices.findLockedById(id)
                .orElseThrow(() -> new IllegalArgumentException("Invoice not found"));

        Order order = invoiceOrder(request.orderId());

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

        applyAdjustments(existing, request);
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
    @Transactional
    public ResponseEntity<InvoiceResponse> cancelInvoice(@PathVariable Long id) {
        Invoice invoice = invoices.findLockedById(id)
                .orElseThrow(() -> new IllegalArgumentException("Invoice not found"));

        invoice.setStatus(InvoiceStatus.CANCELLED);
        Invoice updated = invoiceService.save(invoice);

        return ResponseEntity.ok().body(invoiceMapper.toInvoiceResponse(updated));
    }

    private void applyAdjustments(Invoice invoice, InvoiceRequest request) {
        if (request.adjustments() != null || !Boolean.TRUE.equals(invoice.getAdjustmentsRecorded())) {
            var adjustments = request.adjustments() == null ? SaleTotals.adjustmentsFor(invoice.getOrder())
                    : PriceAdjustmentRequest.toAdjustments(request.adjustments());
            invoice.recordAdjustments(adjustments);
        }
        SaleTotals.nonNegativeTotal(SaleTotals.invoiceSubtotal(invoice), invoice.getAdjustments());
    }

    private Order invoiceOrder(Long id) {
        Order order = orderService.findById(id).orElseThrow(() -> new IllegalArgumentException("Order not found"));
        if (order.getUser() == null) throw new IllegalArgumentException("The selected order has no customer");
        return order;
    }
}
