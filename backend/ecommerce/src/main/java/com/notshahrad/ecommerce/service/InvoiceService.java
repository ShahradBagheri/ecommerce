package com.notshahrad.ecommerce.service;

import com.notshahrad.ecommerce.base.BaseService;
import com.notshahrad.ecommerce.entity.Invoice;

public interface InvoiceService extends BaseService<Invoice, Long> {
    Invoice save(Invoice invoice);

    Invoice update(Invoice invoice);
}
