package com.notshahrad.ecommerce.dto.invoice;

import com.notshahrad.ecommerce.entity.Invoice;
import com.notshahrad.ecommerce.entity.InvoiceItem;
import com.notshahrad.ecommerce.entity.Order;
import com.notshahrad.ecommerce.entity.ProductVariant;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.enums.InvoiceStatus;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-04-10T15:02:41+0330",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 24.0.2 (Eclipse Adoptium)"
)
@Component
public class InvoiceMapperImpl implements InvoiceMapper {

    @Override
    public Invoice toInvoice(InvoiceRequest invoiceRequest) {
        if ( invoiceRequest == null ) {
            return null;
        }

        Invoice invoice = new Invoice();

        invoice.setUser( invoiceRequestToUser( invoiceRequest ) );
        invoice.setOrder( invoiceRequestToOrder( invoiceRequest ) );
        if ( invoiceRequest.dueDate() != null ) {
            invoice.setDueDate( LocalDateTime.parse( invoiceRequest.dueDate() ) );
        }
        invoice.setStatus( invoiceRequest.status() );

        invoice.setInvoiceDate( java.time.LocalDateTime.now() );

        return invoice;
    }

    @Override
    public InvoiceItem toInvoiceItem(InvoiceItemRequest itemRequest) {
        if ( itemRequest == null ) {
            return null;
        }

        InvoiceItem invoiceItem = new InvoiceItem();

        invoiceItem.setQuantity( itemRequest.quantity() );
        if ( itemRequest.unitPrice() != null ) {
            invoiceItem.setUnitPrice( new BigDecimal( itemRequest.unitPrice() ) );
        }

        return invoiceItem;
    }

    @Override
    public InvoiceItemResponse toInvoiceItemResponse(InvoiceItem invoiceItem) {
        if ( invoiceItem == null ) {
            return null;
        }

        Long id = null;
        Long productVariantId = null;
        Long quantity = null;
        BigDecimal unitPrice = null;
        BigDecimal totalPrice = null;

        id = invoiceItem.getId();
        productVariantId = invoiceItemProductVariantId( invoiceItem );
        quantity = invoiceItem.getQuantity();
        unitPrice = invoiceItem.getUnitPrice();
        totalPrice = invoiceItem.getTotalPrice();

        InvoiceItemResponse invoiceItemResponse = new InvoiceItemResponse( id, productVariantId, quantity, unitPrice, totalPrice );

        return invoiceItemResponse;
    }

    @Override
    public InvoiceResponse toInvoiceResponse(Invoice invoice) {
        if ( invoice == null ) {
            return null;
        }

        Long id = null;
        Long userId = null;
        Long orderId = null;
        LocalDateTime invoiceDate = null;
        LocalDateTime dueDate = null;
        InvoiceStatus status = null;
        List<InvoiceItemResponse> items = null;

        id = invoice.getId();
        userId = invoiceUserId( invoice );
        orderId = invoiceOrderId( invoice );
        invoiceDate = invoice.getInvoiceDate();
        dueDate = invoice.getDueDate();
        status = invoice.getStatus();
        items = invoiceItemListToInvoiceItemResponseList( invoice.getItems() );

        InvoiceResponse invoiceResponse = new InvoiceResponse( id, userId, orderId, invoiceDate, dueDate, status, items );

        return invoiceResponse;
    }

    protected User invoiceRequestToUser(InvoiceRequest invoiceRequest) {
        if ( invoiceRequest == null ) {
            return null;
        }

        User user = new User();

        user.setId( invoiceRequest.userId() );

        return user;
    }

    protected Order invoiceRequestToOrder(InvoiceRequest invoiceRequest) {
        if ( invoiceRequest == null ) {
            return null;
        }

        Order order = new Order();

        order.setId( invoiceRequest.orderId() );

        return order;
    }

    private Long invoiceItemProductVariantId(InvoiceItem invoiceItem) {
        if ( invoiceItem == null ) {
            return null;
        }
        ProductVariant productVariant = invoiceItem.getProductVariant();
        if ( productVariant == null ) {
            return null;
        }
        Long id = productVariant.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private Long invoiceUserId(Invoice invoice) {
        if ( invoice == null ) {
            return null;
        }
        User user = invoice.getUser();
        if ( user == null ) {
            return null;
        }
        Long id = user.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private Long invoiceOrderId(Invoice invoice) {
        if ( invoice == null ) {
            return null;
        }
        Order order = invoice.getOrder();
        if ( order == null ) {
            return null;
        }
        Long id = order.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    protected List<InvoiceItemResponse> invoiceItemListToInvoiceItemResponseList(List<InvoiceItem> list) {
        if ( list == null ) {
            return null;
        }

        List<InvoiceItemResponse> list1 = new ArrayList<InvoiceItemResponse>( list.size() );
        for ( InvoiceItem invoiceItem : list ) {
            list1.add( toInvoiceItemResponse( invoiceItem ) );
        }

        return list1;
    }
}
