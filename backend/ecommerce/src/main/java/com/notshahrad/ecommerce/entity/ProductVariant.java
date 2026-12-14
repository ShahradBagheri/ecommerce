package com.notshahrad.ecommerce.entity;

import com.notshahrad.ecommerce.base.BaseEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.Optional;
import java.util.List;

@EqualsAndHashCode(callSuper = true)
@Entity
@Data
public class ProductVariant extends BaseEntity {

    private String name;

    @ManyToOne
    private Product product;

    private BigDecimal amount;

    @ManyToOne
    private Unit unit;

    private BigDecimal baseUnitAmount;

    @OneToOne(mappedBy = "productVariant")
    private ProductStock stock;

    @OneToMany(mappedBy = "variant")
    private List<ProductPrice> prices;

    public Optional<ProductPrice> activePriceOn(LocalDate date) {
        if (prices == null) return Optional.empty();
        return prices.stream()
                .filter(price -> !price.getStartDate().isAfter(date))
                .filter(price -> price.getEndDate() == null || !price.getEndDate().isBefore(date))
                .max(Comparator.comparing(ProductPrice::getStartDate).thenComparing(ProductPrice::getId));
    }

}
