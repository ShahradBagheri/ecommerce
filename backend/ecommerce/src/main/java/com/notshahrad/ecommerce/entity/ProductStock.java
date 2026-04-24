package com.notshahrad.ecommerce.entity;

import com.notshahrad.ecommerce.base.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.OneToOne;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.math.BigDecimal;

@EqualsAndHashCode(callSuper = true)
@Entity
@Data
public class ProductStock extends BaseEntity {

    @OneToOne
    private Product product;

    @OneToOne
    private ProductVariant productVariant;

    private BigDecimal quantity = BigDecimal.ZERO;
}
