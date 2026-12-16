package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.base.BaseServiceImpl;
import com.notshahrad.ecommerce.dto.productprice.ProductPriceSearchCriteria;
import com.notshahrad.ecommerce.entity.ProductPrice;
import com.notshahrad.ecommerce.exception.DateRangeOverlapException;
import com.notshahrad.ecommerce.repository.ProductPriceRepository;
import com.notshahrad.ecommerce.service.ProductPriceService;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
public class ProductPriceServiceImpl extends BaseServiceImpl<ProductPrice,Long> implements ProductPriceService {

    private final ProductPriceRepository productPriceRepository;

    @Autowired
    protected ProductPriceServiceImpl(ProductPriceRepository productPriceRepository) {
        super(productPriceRepository);
        this.productPriceRepository = productPriceRepository;
    }

    @Override
    @Transactional
    public ProductPrice save(ProductPrice productPrice) {
        prepareWindow(productPrice);
        return productPriceRepository.save(productPrice);
    }

    @Override
    @Transactional
    public ProductPrice update(ProductPrice productPrice) {
        if (productPrice.getId() == null) {
            throw new IllegalArgumentException("ProductPrice id is required for update");
        }
        prepareWindow(productPrice);
        ProductPrice existing = productPriceRepository.findById(productPrice.getId())
                .orElseThrow(() -> new IllegalArgumentException("ProductPrice not found"));
        existing.setStartDate(productPrice.getStartDate());
        existing.setEndDate(productPrice.getEndDate());
        existing.setVariant(productPrice.getVariant());
        existing.setBasePrice(productPrice.getBasePrice());
        existing.setSalePrice(productPrice.getSalePrice());
        return productPriceRepository.save(existing);
    }

    @Override
    public Page<ProductPrice> criteriaSearch(ProductPriceSearchCriteria productPriceSearchCriteria, Pageable pageable) {
        Specification<ProductPrice> specification = (root, criteriaQuery, criteriaBuilder) -> {
            List<Predicate> predicates = new ArrayList<>();
            Join<ProductPrice, ?> variantJoin = root.join("variant", JoinType.LEFT);
            Join<?, ?> productJoin = variantJoin.join("product", JoinType.LEFT);

            if (productPriceSearchCriteria.variantId() != null && productPriceSearchCriteria.variantId() > 0)
                predicates.add(criteriaBuilder.equal(variantJoin.get("id"), productPriceSearchCriteria.variantId()));
            if (productPriceSearchCriteria.variantName() != null && !productPriceSearchCriteria.variantName().isEmpty())
                predicates.add(criteriaBuilder.like(criteriaBuilder.lower(variantJoin.get("name")), "%" + productPriceSearchCriteria.variantName().toLowerCase() + "%"));
            if (productPriceSearchCriteria.productName() != null && !productPriceSearchCriteria.productName().isEmpty())
                predicates.add(criteriaBuilder.like(criteriaBuilder.lower(productJoin.get("name")), "%" + productPriceSearchCriteria.productName().toLowerCase() + "%"));
            return criteriaBuilder.and(predicates.toArray(new Predicate[0]));
        };
        return productPriceRepository.findAll(specification, pageable);
    }

    private void prepareWindow(ProductPrice price) {
        LocalDate start = price.getStartDate();
        LocalDate end = price.getEndDate();
        if (price.getVariant() == null || price.getVariant().getId() == null || start == null) {
            throw new IllegalArgumentException("Product price variant and start date are required");
        }
        if (end != null && end.isBefore(start)) {
            throw new IllegalArgumentException("End date must be on or after start date");
        }
        Long variantId = productPriceRepository.lockVariant(price.getVariant().getId())
                .orElseThrow(() -> new IllegalArgumentException("Product variant not found"));
        for (ProductPrice other : productPriceRepository.findByVariantId(variantId)) {
            if (other.getId().equals(price.getId())) continue;
            if (end != null && other.getStartDate().isAfter(end)) continue;
            if (other.getEndDate() != null && other.getEndDate().isBefore(start)) continue;
            if (other.getEndDate() == null && other.getStartDate().isBefore(start)) {
                other.setEndDate(start.minusDays(1));
            } else {
                throw new DateRangeOverlapException(other.getStartDate(), other.getEndDate());
            }
        }
    }
}
