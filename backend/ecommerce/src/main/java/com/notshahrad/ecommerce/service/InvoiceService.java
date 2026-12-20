package com.notshahrad.ecommerce.service;

import com.notshahrad.ecommerce.base.BaseService;
import com.notshahrad.ecommerce.entity.Invoice;
import com.notshahrad.ecommerce.entity.Order;

public interface InvoiceService extends BaseService<Invoice, Long> {
    Invoice save(Invoice invoice);

    Invoice update(Invoice invoice);

    void preserveLegacyAdjustments(Order order);
}
