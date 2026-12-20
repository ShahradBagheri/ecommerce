package com.notshahrad.ecommerce.entity;

import com.notshahrad.ecommerce.base.BaseEntity;
import com.notshahrad.ecommerce.enums.OrderStatus;
import com.notshahrad.ecommerce.enums.PaymentStatus;
import java.time.Instant;
import java.util.Map;
import java.util.TreeMap;
import jakarta.persistence.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Data
@Table(name = "orders", indexes = @Index(name = "orders_payment_due", columnList = "payment_expires_at"))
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
    @Column(precision = 9, scale = 6)
    private BigDecimal deliveryLatitude;
    @Column(precision = 9, scale = 6)
    private BigDecimal deliveryLongitude;
    private LocalDate deliveryDate;
    private LocalTime deliveryStart;
    private LocalTime deliveryEnd;
    private String deliveryTimezone;

    @Column(precision = 19, scale = 2)
    private BigDecimal shippingAmount = BigDecimal.ZERO;
    @Column(precision = 5, scale = 2)
    private BigDecimal taxPercentage = BigDecimal.ZERO;
    @Column(precision = 19, scale = 2)
    private BigDecimal taxAmount = BigDecimal.ZERO;

    @ElementCollection
    @CollectionTable(name = "order_adjustments", joinColumns = @JoinColumn(name = "order_id"))
    @OrderColumn(name = "position")
    private List<PriceAdjustment> adjustments = new ArrayList<>();

    private Boolean fixedAdjustments;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<OrderItem> items = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    private OrderStatus status;

    @Column(precision = 19, scale = 2, updatable = false)
    private BigDecimal simulatedPaymentTotal;

    @Enumerated(EnumType.STRING)
    private PaymentStatus paymentStatus;

    @Column(name = "payment_expires_at")
    private Instant paymentExpiresAt;

    // Snapshot stock IDs and base quantities so later catalog changes cannot alter a release.
    @ElementCollection
    @CollectionTable(name = "order_stock_holds", joinColumns = @JoinColumn(name = "order_id"))
    @MapKeyColumn(name = "stock_id")
    @Column(name = "amount", precision = 38, scale = 2)
    private Map<Long, BigDecimal> stockHolds = new TreeMap<>();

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
