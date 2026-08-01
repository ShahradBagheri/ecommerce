package com.notshahrad.ecommerce.entity;

import com.notshahrad.ecommerce.base.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.ManyToOne;
import lombok.Data;

@Entity
@Data
public class CartItem extends BaseEntity {

    @ManyToOne
    private ProductVariant productVariant;

    @ManyToOne
    private Cart cart;

    private Long quantity;

    private Double pricePerUnit;

}
