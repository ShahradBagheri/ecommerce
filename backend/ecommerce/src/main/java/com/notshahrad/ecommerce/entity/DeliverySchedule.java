package com.notshahrad.ecommerce.entity;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Data
public class DeliverySchedule {
    @Id
    private Long id = 1L;
    @Column(nullable = false, columnDefinition = "text")
    private String scheduleJson;
}
