package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.base.BaseServiceImpl;
import com.notshahrad.ecommerce.entity.Invoice;
import com.notshahrad.ecommerce.repository.InvoiceRepository;
import com.notshahrad.ecommerce.service.InvoiceService;
import org.springframework.stereotype.Service;

@Service
public class InvoiceServiceImpl extends BaseServiceImpl<Invoice, Long> implements InvoiceService {

    private final InvoiceRepository invoiceRepository;

    public InvoiceServiceImpl(InvoiceRepository invoiceRepository) {
        super(invoiceRepository);
        this.invoiceRepository = invoiceRepository;
    }

    @Override
    public Invoice save(Invoice invoice) {
        return invoiceRepository.save(invoice);
    }

    @Override
    public Invoice update(Invoice invoice) {
        if (invoice.getId() == null) {
            throw new IllegalArgumentException("Invoice id is required for update");
        }
        invoiceRepository.findById(invoice.getId())
                .orElseThrow(() -> new IllegalArgumentException("Invoice not found"));
        return invoiceRepository.save(invoice);
    }
}
