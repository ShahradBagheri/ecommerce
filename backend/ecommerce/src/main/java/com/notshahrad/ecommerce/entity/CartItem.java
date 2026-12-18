package com.notshahrad.ecommerce.entity;

import com.notshahrad.ecommerce.base.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.ManyToOne;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Getter
@Setter
public class CartItem extends BaseEntity {

    @ManyToOne
    private ProductVariant productVariant;

    @ManyToOne
    private Cart cart;

    private Long quantity;

    private BigDecimal pricePerUnit;

}
