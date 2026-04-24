package com.notshahrad.ecommerce.controller.admin;

import com.notshahrad.ecommerce.dto.invoice.InvoiceItemResponse;
import com.notshahrad.ecommerce.dto.invoice.InvoiceMapper;
import com.notshahrad.ecommerce.entity.Invoice;
import com.notshahrad.ecommerce.entity.InvoiceItem;
import com.notshahrad.ecommerce.entity.ProductVariant;
import com.notshahrad.ecommerce.service.InvoiceItemService;
import com.notshahrad.ecommerce.service.InvoiceService;
import com.notshahrad.ecommerce.service.ProductVariantService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@PreAuthorize("hasRole('ADMIN')")
@RequestMapping("/admin/invoice-item")
public class AdminInvoiceItemController {

    private final InvoiceItemService invoiceItemService;
    private final InvoiceService invoiceService;
    private final ProductVariantService productVariantService;
    private final InvoiceMapper invoiceMapper;

    @Autowired
    public AdminInvoiceItemController(InvoiceItemService invoiceItemService,
                                      InvoiceService invoiceService,
                                      ProductVariantService productVariantService,
                                      InvoiceMapper invoiceMapper) {
        this.invoiceItemService = invoiceItemService;
        this.invoiceService = invoiceService;
        this.productVariantService = productVariantService;
        this.invoiceMapper = invoiceMapper;
    }

    @GetMapping("/all")
    public ResponseEntity<List<InvoiceItemResponse>> getAll() {
        List<InvoiceItemResponse> response = invoiceItemService.findAll().stream()
                .map(invoiceMapper::toInvoiceItemResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<InvoiceItemResponse> getById(@PathVariable Long id) {
        InvoiceItem item = invoiceItemService.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("InvoiceItem not found"));
        return ResponseEntity.ok(invoiceMapper.toInvoiceItemResponse(item));
    }

    @PostMapping("/save")
    public ResponseEntity<InvoiceItemResponse> save(@RequestParam Long invoiceId,
                                                    @RequestParam Long productVariantId,
                                                    @RequestParam Long quantity,
                                                    @RequestParam String unitPrice) {
        Invoice invoice = invoiceService.findById(invoiceId)
                .orElseThrow(() -> new IllegalArgumentException("Invoice not found"));
        ProductVariant variant = productVariantService.findById(productVariantId)
                .orElseThrow(() -> new IllegalArgumentException("ProductVariant not found"));

        InvoiceItem item = new InvoiceItem();
        item.setInvoice(invoice);
        item.setProductVariant(variant);
        item.setQuantity(quantity);
        item.setUnitPrice(new BigDecimal(unitPrice));
        item.setTotalPrice(item.getUnitPrice().multiply(BigDecimal.valueOf(quantity)));

        InvoiceItem saved = invoiceItemService.save(item);
        return ResponseEntity.ok(invoiceMapper.toInvoiceItemResponse(saved));
    }

    @PutMapping("/update/{id}")
    public ResponseEntity<InvoiceItemResponse> update(@PathVariable Long id,
                                                      @RequestParam Long quantity,
                                                      @RequestParam String unitPrice) {
        InvoiceItem existing = invoiceItemService.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("InvoiceItem not found"));

        existing.setQuantity(quantity);
        existing.setUnitPrice(new BigDecimal(unitPrice));
        existing.setTotalPrice(existing.getUnitPrice().multiply(BigDecimal.valueOf(quantity)));

        InvoiceItem updated = invoiceItemService.update(existing);
        return ResponseEntity.ok(invoiceMapper.toInvoiceItemResponse(updated));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        invoiceItemService.deleteById(id);
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }
}