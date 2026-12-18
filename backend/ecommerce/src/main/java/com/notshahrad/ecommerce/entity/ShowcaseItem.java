package com.notshahrad.ecommerce.entity;

import com.notshahrad.ecommerce.base.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.ManyToOne;
import lombok.Data;

@Entity
@Data
public class ShowcaseItem extends BaseEntity {

    @ManyToOne
    private Brand brand;

    @ManyToOne
    private Product product;

    @ManyToOne
    private Category category;

    @ManyToOne
    private Subcategory subcategory;

    private String imageUrl;

    private Boolean mini;

    private String caption;

    private Long[] subcategoryIds;

    private Long priority;
}
