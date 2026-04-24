package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.base.BaseServiceImpl;
import com.notshahrad.ecommerce.entity.InvoiceItem;
import com.notshahrad.ecommerce.repository.InvoiceItemRepository;
import com.notshahrad.ecommerce.service.InvoiceItemService;
import org.springframework.stereotype.Service;

@Service
public class InvoiceItemServiceImpl extends BaseServiceImpl<InvoiceItem, Long> implements InvoiceItemService {

    private final InvoiceItemRepository invoiceItemRepository;

    public InvoiceItemServiceImpl(InvoiceItemRepository invoiceItemRepository) {
        super(invoiceItemRepository);
        this.invoiceItemRepository = invoiceItemRepository;
    }

    @Override
    public InvoiceItem save(InvoiceItem invoiceItem) {
        return invoiceItemRepository.save(invoiceItem);
    }

    @Override
    public InvoiceItem update(InvoiceItem invoiceItem) {
        if (invoiceItem.getId() == null) {
            throw new IllegalArgumentException("InvoiceItem id is required for update");
        }
        invoiceItemRepository.findById(invoiceItem.getId())
                .orElseThrow(() -> new IllegalArgumentException("InvoiceItem not found"));
        return invoiceItemRepository.save(invoiceItem);
    }
}
