package com.notshahrad.ecommerce.dto.invoice;

import com.notshahrad.ecommerce.entity.Invoice;
import com.notshahrad.ecommerce.entity.InvoiceItem;
import com.notshahrad.ecommerce.entity.Order;
import com.notshahrad.ecommerce.dto.delivery.OrderDeliveryResponse;
import com.notshahrad.ecommerce.dto.sale.SaleTotals;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.factory.Mappers;

@Mapper(componentModel = "spring", imports = SaleTotals.class)
public interface InvoiceMapper {

    InvoiceMapper INSTANCE = Mappers.getMapper(InvoiceMapper.class);

    @Mapping(target = "order.id", source = "orderId")
    @Mapping(target = "invoiceDate", expression = "java(java.time.LocalDateTime.now())")
    @Mapping(target = "items", ignore = true)
    Invoice toInvoice(InvoiceRequest invoiceRequest);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "invoice", ignore = true)
    @Mapping(target = "productVariant", ignore = true)
    InvoiceItem toInvoiceItem(InvoiceItemRequest itemRequest);

    @Mapping(target = "id", source = "id")
    @Mapping(target = "productVariantId", source = "productVariant.id")
    @Mapping(target = "quantity", source = "quantity")
    @Mapping(target = "unitPrice", source = "unitPrice")
    InvoiceItemResponse toInvoiceItemResponse(InvoiceItem invoiceItem);

    @Mapping(target = "id", source = "id")
    @Mapping(target = "userId", source = "order.user.id")
    @Mapping(target = "orderId", source = "order.id")
    @Mapping(target = "invoiceDate", source = "invoiceDate")
    @Mapping(target = "dueDate", source = "dueDate")
    @Mapping(target = "status", source = "status")
    @Mapping(target = "delivery", source = "order")
    @Mapping(target = "adjustments", expression = "java(SaleTotals.adjustmentsFor(invoice.getOrder()))")
    @Mapping(target = "items", source = "items")
    InvoiceResponse toInvoiceResponse(Invoice invoice);

    OrderDeliveryResponse toDeliveryResponse(Order order);
}
