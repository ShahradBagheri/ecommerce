package com.notshahrad.ecommerce.entity;

import com.notshahrad.ecommerce.base.BaseEntity;
import com.notshahrad.ecommerce.enums.MovementDirection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import lombok.Data;
import lombok.EqualsAndHashCode;

@EqualsAndHashCode(callSuper = true)
@Entity
@Data
public class MovementType extends BaseEntity {

    private String name;

    @Enumerated(EnumType.STRING)
    private MovementDirection movementDirection;
}
