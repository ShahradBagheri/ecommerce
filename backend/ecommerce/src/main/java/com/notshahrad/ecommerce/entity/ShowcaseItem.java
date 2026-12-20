package com.notshahrad.ecommerce.entity;

import com.notshahrad.ecommerce.base.BaseEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.Check;

@Entity
@Table(name = "showcase_link", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"showcase_id", "brand_id"}),
        @UniqueConstraint(columnNames = {"showcase_id", "product_id"}),
        @UniqueConstraint(columnNames = {"showcase_id", "category_id"}),
        @UniqueConstraint(columnNames = {"showcase_id", "subcategory_id"})
})
@Check(constraints = """
        (case when brand_id is null then 0 else 1 end +
         case when product_id is null then 0 else 1 end +
         case when category_id is null then 0 else 1 end +
         case when subcategory_id is null then 0 else 1 end) = 1
        """)
@Getter
@Setter
public class ShowcaseItem extends BaseEntity {
    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    private Showcase showcase;

    @ManyToOne
    private Brand brand;

    @ManyToOne
    private Product product;

    @ManyToOne
    private Category category;

    @ManyToOne
    private Subcategory subcategory;
}
