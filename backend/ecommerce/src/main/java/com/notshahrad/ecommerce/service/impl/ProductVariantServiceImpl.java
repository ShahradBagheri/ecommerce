package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.base.BaseServiceImpl;
import com.notshahrad.ecommerce.dto.productvariant.ProductVariantMapper;
import com.notshahrad.ecommerce.dto.productvariant.ProductVariantSearchCriteria;
import com.notshahrad.ecommerce.entity.*;
import com.notshahrad.ecommerce.enums.ProductStockType;
import com.notshahrad.ecommerce.repository.ProductRepository;
import com.notshahrad.ecommerce.repository.ProductVariantRepository;
import com.notshahrad.ecommerce.service.ProductService;
import com.notshahrad.ecommerce.service.ProductStockService;
import com.notshahrad.ecommerce.service.ProductVariantService;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Service
public class ProductVariantServiceImpl extends BaseServiceImpl<ProductVariant,Long> implements ProductVariantService {

    private final ProductVariantRepository productVariantRepository;
    private final ProductStockService productStockService;
    private final ProductRepository productRepository;

    @Autowired
    protected ProductVariantServiceImpl(ProductVariantRepository productVariantRepository,
                                        ProductStockService productStockService,
                                        ProductRepository productRepository) {
        super(productVariantRepository);
        this.productVariantRepository = productVariantRepository;
        this.productStockService = productStockService;
        this.productRepository = productRepository;
    }

    @Override
    public ProductVariant save(ProductVariant productVariant) {
        Product product = productRepository.findById(
                productVariant.getProduct().getId()
        ).orElseThrow(() -> new RuntimeException("Product not found"));

        productVariant.setProduct(product);

        ProductVariant saved = productVariantRepository.save(productVariant);

        if (product.getProductStockType().equals(ProductStockType.VARIANT)) {
            productStockService.createDefaultVariantStock(saved);
        }

        return saved;
    }

    @Override
    public ProductVariant update(ProductVariant productVariant) {
        if (productVariant.getId() == null) {
            throw new IllegalArgumentException("ProductVariant id is required for update");
        }
        productVariantRepository.findById(productVariant.getId())
                .orElseThrow(() -> new IllegalArgumentException("ProductVariant not found"));
        return productVariantRepository.save(productVariant);
    }

    @Override
    public void createDefaultSharedVariant(Product product) {
        ProductVariant productVariant =  new ProductVariant();
        productVariant.setProduct(product);
        productVariant.setAmount(BigDecimal.ONE);
        productVariant.setBaseUnitAmount(BigDecimal.ONE);
        productVariant.setUnit(product.getBaseUnit());
        productVariant.setName(product.getName());
        productVariantRepository.save(productVariant);
    }

    @Override
    public Page<ProductVariant> criteriaSearch(ProductVariantSearchCriteria productVariantSearchCriteria, Pageable pageable) {
        Specification<ProductVariant> specification = (root, criteriaQuery, criteriaBuilder) -> {
            List<Predicate> predicates = new ArrayList<>();
            Join<ProductVariant, Product> productJoin = root.join("product" , JoinType.LEFT);
            Join<ProductVariant, Unit> unitJoin = root.join("unit" , JoinType.LEFT);
            if(productVariantSearchCriteria.name() != null && !productVariantSearchCriteria.name().isEmpty())
                predicates.add(criteriaBuilder.like(criteriaBuilder.lower(root.get("name")),"%" + productVariantSearchCriteria.name().toLowerCase() + "%"));
            if(productVariantSearchCriteria.productName() != null && !productVariantSearchCriteria.productName().isEmpty())
                predicates.add(criteriaBuilder.like(criteriaBuilder.lower(productJoin.get("name")),"%" + productVariantSearchCriteria.productName().toLowerCase() + "%"));
            if(productVariantSearchCriteria.amount() != null && productVariantSearchCriteria.amount() > 0)
                predicates.add(criteriaBuilder.equal(root.get("amount"), productVariantSearchCriteria.amount()));
            if(productVariantSearchCriteria.unitId() != null && productVariantSearchCriteria.unitId() > 0)
                predicates.add(criteriaBuilder.equal(unitJoin.get("id"), productVariantSearchCriteria.unitId()));
            if(productVariantSearchCriteria.baseUnitAmount() != null &&  productVariantSearchCriteria.baseUnitAmount() > 0)
                predicates.add(criteriaBuilder.equal(root.get("baseUnitAmount"), productVariantSearchCriteria.baseUnitAmount()));
            return criteriaBuilder.and(predicates.toArray(new Predicate[predicates.size()]));
        };
        return productVariantRepository.findAll(specification,pageable);
    }

    @Override
    public List<ProductVariant> findByProductStockType(ProductStockType stockType) {
        return productVariantRepository.findByProduct_productStockType(stockType);
    }
}
