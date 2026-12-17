package com.notshahrad.ecommerce.entity;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;

@Entity
@Data
public class SaleSettings {
    @Id
    private Long id = 1L;
    @Column(nullable = false)
    private boolean shippingEnabled;
    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal shippingAmount = BigDecimal.ZERO;
    @Column(nullable = false)
    private boolean taxEnabled;
    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal taxPercentage = BigDecimal.ZERO;
}
