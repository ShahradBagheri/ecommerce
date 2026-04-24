package com.notshahrad.ecommerce.service;

import com.notshahrad.ecommerce.base.BaseService;
import com.notshahrad.ecommerce.entity.InvoiceItem;

public interface InvoiceItemService extends BaseService<InvoiceItem, Long> {
    InvoiceItem save(InvoiceItem invoiceItem);

    InvoiceItem update(InvoiceItem invoiceItem);
}
