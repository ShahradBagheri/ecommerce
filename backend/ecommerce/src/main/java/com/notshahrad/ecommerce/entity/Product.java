package com.notshahrad.ecommerce.entity;

import com.notshahrad.ecommerce.base.BaseEntity;
import com.notshahrad.ecommerce.enums.ProductStockType;
import jakarta.persistence.*;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.util.List;

@EqualsAndHashCode(callSuper = true)
@Entity
@Data
public class Product extends BaseEntity {

    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    private Boolean descriptionFormatted;

    @ManyToOne
    private Brand brand;

    private String imageUrl;

    @Column(nullable = false)
    private ProductStockType productStockType;

    @ManyToOne
    private Unit baseUnit;

    @ManyToOne
    @JoinColumn(name = "subcategory_id")
    private Subcategory subcategory;

    @OneToOne(mappedBy = "product")
    private ProductStock stock;

    @OneToMany(mappedBy = "product")
    private List<ProductVariant> variants;

    private Long priority;
}
