package com.notshahrad.ecommerce.entity;

import com.notshahrad.ecommerce.base.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.ManyToOne;
import lombok.Data;

import java.math.BigDecimal;

@Entity
@Data
public class StockMovement extends BaseEntity {

    @ManyToOne
    private Product product;

    @ManyToOne
    private ProductVariant variant;

    private BigDecimal moveAmount;

    @ManyToOne
    private MovementType movementType;
}
