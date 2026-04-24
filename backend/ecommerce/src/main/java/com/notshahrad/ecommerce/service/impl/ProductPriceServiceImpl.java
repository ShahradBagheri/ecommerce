package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.base.BaseServiceImpl;
import com.notshahrad.ecommerce.dto.productprice.ProductPriceMapper;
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
import java.util.Optional;

@Service
public class ProductPriceServiceImpl extends BaseServiceImpl<ProductPrice,Long> implements ProductPriceService {

    private final ProductPriceRepository productPriceRepository;
    private final ProductPriceMapper productPriceMapper;

    @Autowired
    protected ProductPriceServiceImpl(ProductPriceRepository productPriceRepository,
                                     ProductPriceMapper productPriceMapper) {
        super(productPriceRepository);
        this.productPriceRepository = productPriceRepository;
        this.productPriceMapper = productPriceMapper;
    }

    @Override
    @Transactional
    public ProductPrice save(ProductPrice productPrice) {
        if (productPrice.getVariant() == null || productPrice.getStartDate() == null) {
            throw new IllegalArgumentException("Product price variant and start date are required");
        }
        handleOverlappingPrices(productPrice.getStartDate(), productPrice.getEndDate(), productPrice.getVariant().getId());
        return productPriceRepository.save(productPrice);
    }

    @Override
    @Transactional
    public ProductPrice update(ProductPrice productPrice) {
        if (productPrice.getId() == null) {
            throw new IllegalArgumentException("ProductPrice id is required for update");
        }
        ProductPrice existing = productPriceRepository.findById(productPrice.getId())
                .orElseThrow(() -> new IllegalArgumentException("ProductPrice not found"));
        handleOverlappingPrices(productPrice.getStartDate(), productPrice.getEndDate(), productPrice.getVariant().getId());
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

    private void handleOverlappingPrices(LocalDate startDate, LocalDate endDate, Long variantId) {
        boolean overlap = productPriceRepository.existsOverlap(startDate, endDate, variantId);
        if(overlap){
            Optional<ProductPrice> previousPrice = productPriceRepository.findTopByStartDateLessThanAndVariant_IdOrderByStartDateDesc(startDate,variantId);
            if(previousPrice.isPresent()){
                ProductPrice previous = previousPrice.get();
                if (previous.getEndDate() == null) {
                    previous.setEndDate(startDate);
                    productPriceRepository.save(previous);
                } else {
                    if (previous.getEndDate().isAfter(startDate)) {
                        throw new DateRangeOverlapException(previous.getEndDate(), startDate);
                    }
                }
            }
        }
    }
}
