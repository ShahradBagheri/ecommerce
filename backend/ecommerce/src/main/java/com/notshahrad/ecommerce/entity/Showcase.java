package com.notshahrad.ecommerce.entity;

import com.notshahrad.ecommerce.base.BaseEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.BatchSize;

import java.util.ArrayList;
import java.util.List;

@Entity
@Getter
@Setter
public class Showcase extends BaseEntity {
    private String imageUrl;
    private Boolean mini;
    private String caption;
    private Long priority;

    @OneToMany(mappedBy = "showcase", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    @BatchSize(size = 32)
    private List<ShowcaseItem> items = new ArrayList<>();
}
