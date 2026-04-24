package com.notshahrad.ecommerce.entity;

import com.notshahrad.ecommerce.base.BaseEntity;
import jakarta.persistence.*;
import lombok.Data;

import java.math.BigDecimal;

@Entity
@Data
public class InvoiceItem extends BaseEntity {

    @ManyToOne
    private Invoice invoice;

    @ManyToOne
    private ProductVariant productVariant;

    private Long quantity;

    private BigDecimal unitPrice;

    private BigDecimal totalPrice;
}