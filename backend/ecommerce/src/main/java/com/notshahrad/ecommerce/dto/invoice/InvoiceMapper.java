package com.notshahrad.ecommerce.dto.invoice;

import com.notshahrad.ecommerce.entity.Invoice;
import com.notshahrad.ecommerce.entity.InvoiceItem;
import com.notshahrad.ecommerce.entity.Order;
import com.notshahrad.ecommerce.dto.delivery.OrderDeliveryResponse;
import com.notshahrad.ecommerce.dto.admin.CustomerContact;
import com.notshahrad.ecommerce.dto.sale.SaleTotals;
import com.notshahrad.ecommerce.dto.sale.PriceAdjustmentResponse;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.factory.Mappers;

@Mapper(componentModel = "spring", imports = {SaleTotals.class, PriceAdjustmentResponse.class})
public interface InvoiceMapper {

    InvoiceMapper INSTANCE = Mappers.getMapper(InvoiceMapper.class);

    @Mapping(target = "order.id", source = "orderId")
    @Mapping(target = "invoiceDate", expression = "java(java.time.LocalDateTime.now())")
    @Mapping(target = "items", ignore = true)
    @Mapping(target = "adjustments", ignore = true)
    @Mapping(target = "adjustmentsRecorded", ignore = true)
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
    @Mapping(target = "customer", source = "order.user")
    @Mapping(target = "subtotal", expression = "java(SaleTotals.invoiceSubtotal(invoice))")
    @Mapping(target = "totalPrice", expression = "java(SaleTotals.total(SaleTotals.invoiceSubtotal(invoice), SaleTotals.invoiceAdjustments(invoice)))")
    @Mapping(target = "adjustments", expression = "java(SaleTotals.invoiceAdjustments(invoice).stream().map(PriceAdjustmentResponse::from).toList())")
    @Mapping(target = "items", source = "items")
    InvoiceResponse toInvoiceResponse(Invoice invoice);

    OrderDeliveryResponse toDeliveryResponse(Order order);

    default CustomerContact toCustomerContact(com.notshahrad.ecommerce.entity.User user) {
        return CustomerContact.from(user);
    }
}
