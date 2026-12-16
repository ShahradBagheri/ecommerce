package com.notshahrad.ecommerce.entity;

import com.notshahrad.ecommerce.base.BaseEntity;
import com.notshahrad.ecommerce.enums.OrderStatus;
import jakarta.persistence.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Data
@Table(name = "orders")
public class Order extends BaseEntity {

    @ManyToOne
    private User user;

    @Column(unique = true)
    private String orderNumber;

    private LocalDateTime orderDate;

    private String deliveryName;
    private String deliveryEmail;
    private String deliveryAddress;
    private String deliveryCity;
    private String deliveryPostalCode;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<OrderItem> items = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    private OrderStatus status;

    @PrePersist
    private void setDefaults() {
        if (orderDate == null) {
            orderDate = LocalDateTime.now();
        }
        if (orderNumber == null || orderNumber.isBlank()) {
            orderNumber = "ORD-" + DateTimeFormatter.ofPattern("yyyyMMddHHmmss").format(orderDate)
                    + "-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        }
    }
}
