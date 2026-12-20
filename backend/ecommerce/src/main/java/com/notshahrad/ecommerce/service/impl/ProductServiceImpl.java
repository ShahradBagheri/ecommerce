package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.base.BaseServiceImpl;
import com.notshahrad.ecommerce.dto.product.ProductCard;
import com.notshahrad.ecommerce.dto.product.ProductCardFilter;
import com.notshahrad.ecommerce.dto.product.ProductMapper;
import com.notshahrad.ecommerce.dto.product.ProductSearchCriteria;
import com.notshahrad.ecommerce.entity.Category;
import com.notshahrad.ecommerce.entity.Brand;
import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.entity.Subcategory;
import com.notshahrad.ecommerce.entity.Unit;
import com.notshahrad.ecommerce.enums.ProductStockType;
import com.notshahrad.ecommerce.repository.ProductRepository;
import com.notshahrad.ecommerce.repository.BrandRepository;
import com.notshahrad.ecommerce.service.*;
import com.notshahrad.ecommerce.util.FileStorageService;
import com.notshahrad.ecommerce.util.ProductDescription;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;

import java.util.ArrayList;
import java.util.List;
import java.io.IOException;
import org.springframework.web.multipart.MultipartFile;

@Service
public class ProductServiceImpl extends BaseServiceImpl<Product,Long> implements ProductService {

    private final ProductRepository productRepository;
    private final BrandRepository brands;
    private final SubcategoryService subcategoryService;
    private final UnitService unitService;
    private final FileStorageService fileStorageService;
    private final ProductStockService productStockService;
    private final ProductVariantService productVariantService;

    @Autowired
    protected ProductServiceImpl(ProductRepository productRepository,
                                 SubcategoryService subcategoryService,
                                 UnitService unitService,
                                 ProductMapper productMapper,
                                 FileStorageService fileStorageService,
                                 ProductStockService productStockService,
                                 ProductVariantService productVariantService,
                                 BrandRepository brands) {
        super(productRepository);
        this.productRepository = productRepository;
        this.brands = brands;
        this.subcategoryService = subcategoryService;
        this.unitService = unitService;
        this.fileStorageService = fileStorageService;
        this.productStockService = productStockService;
        this.productVariantService = productVariantService;
    }

    @Override
    @Transactional
    public Product save(Product product) {
        var subCategory = subcategoryService.findById(product.getSubcategory().getId())
                .orElseThrow(() -> new IllegalArgumentException("Subcategory not found"));
        var baseUnit = unitService.findById(product.getBaseUnit().getId())
                .orElseThrow(() -> new IllegalArgumentException("Unit not found"));

        product.setSubcategory(subCategory);
        product.setBaseUnit(baseUnit);
        product.setBrand(resolveBrand(product.getBrand()));
        sanitizeDescription(product);
        repository.save(product);

        if(product.getProductStockType().equals(ProductStockType.SHARED)) {
            productStockService.createDefaultSharedStock(product);
        }
        return product;
    }

    @Override
    @Transactional(isolation = Isolation.SERIALIZABLE, rollbackFor = IOException.class)
    public String replaceImage(Long id, String expectedUrl, MultipartFile image) throws IOException {
        Product product = repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Product not found"));
        if (expectedUrl == null || expectedUrl.isBlank() || !expectedUrl.equals(product.getImageUrl())) {
            throw new IllegalArgumentException("Product photo changed. Check the current filename.");
        }
        // Keep the previous file available for rollback and cached product pages.
        String url = fileStorageService.saveFile(image);
        product.setImageUrl(url);
        return url;
    }

    @Override
    @Transactional(isolation = Isolation.SERIALIZABLE)
    public Product update(Product product) {
        if (product.getId() == null) {
            throw new IllegalArgumentException("Product id is required for update");
        }

        Product existingProduct = repository.findById(product.getId())
                .orElseThrow(() -> new IllegalArgumentException("Product not found"));

        var subCategory = subcategoryService.findById(product.getSubcategory().getId())
                .orElseThrow(() -> new IllegalArgumentException("Subcategory not found"));
        var baseUnit = unitService.findById(product.getBaseUnit().getId())
                .orElseThrow(() -> new IllegalArgumentException("Unit not found"));

        Brand brand = product.getBrand() == null ? existingProduct.getBrand() : resolveBrand(product.getBrand());
        sanitizeDescription(product);

        if(!product.getProductStockType().equals(existingProduct.getProductStockType())){
            if(product.getProductStockType().equals(ProductStockType.SHARED))
                productStockService.changeStockToShared(product.getId());
            else if (product.getProductStockType().equals(ProductStockType.VARIANT))
                productStockService.changeStockToVariant(product.getId());
            existingProduct.setProductStockType(product.getProductStockType());
        }

        if (product.getImageUrl() != null && !product.getImageUrl().equals(existingProduct.getImageUrl())) {
            fileStorageService.deleteFile(existingProduct.getImageUrl());
            existingProduct.setImageUrl(product.getImageUrl());
        }

        existingProduct.setName(product.getName());
        existingProduct.setDescription(product.getDescription());
        existingProduct.setDescriptionFormatted(product.getDescriptionFormatted());
        existingProduct.setBrand(brand);
        existingProduct.setSubcategory(subCategory);
        existingProduct.setBaseUnit(baseUnit);
        existingProduct.setPriority(product.getPriority());

        repository.save(existingProduct);
        return existingProduct;
    }

    private Brand resolveBrand(Brand brand) {
        if (brand == null || Long.valueOf(0).equals(brand.getId())) return null;
        return brands.findById(brand.getId()).orElseThrow(() -> new IllegalArgumentException("Brand not found"));
    }

    private void sanitizeDescription(Product product) {
        if (Boolean.TRUE.equals(product.getDescriptionFormatted())) {
            String html = ProductDescription.html(product.getDescription(), true);
            if (html == null || ProductDescription.text(html, true).isBlank()) {
                throw new IllegalArgumentException("Product description is required");
            }
            product.setDescription(html);
        }
    }

    @Override
    public void deleteById(Long id) {
        Product product = repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Product not found"));
        repository.deleteById(id);
        if (product.getImageUrl() != null) {
            fileStorageService.deleteFile(product.getImageUrl());
        }
    }

    @Override
    public Page<Product> criteriaSearch(ProductSearchCriteria productSearchCriteria,  Pageable pageable) {
        Specification<Product> specification = (root, criteriaQuery, criteriaBuilder) -> {
            List<Predicate> predicates = new ArrayList<>();
            Join<Product, Subcategory> subcategoryJoin = root.join("subcategory" , JoinType.LEFT);
            Join<Subcategory, Category> categoryJoin = subcategoryJoin.join("category" , JoinType.LEFT);
            Join<Product, Unit> unitJoin = root.join("baseUnit" , JoinType.LEFT);
            if(productSearchCriteria.productName() != null && !productSearchCriteria.productName().isEmpty())
                predicates.add(criteriaBuilder.like(criteriaBuilder.lower(root.get("name")),"%" + productSearchCriteria.productName().toLowerCase() + "%"));
            if(productSearchCriteria.productDescription() != null && !productSearchCriteria.productDescription().isEmpty())
                predicates.add(criteriaBuilder.like(criteriaBuilder.lower(root.get("description")),"%" + productSearchCriteria.productDescription().toLowerCase() + "%"));
            if(productSearchCriteria.categoryId() != null && productSearchCriteria.categoryId() > 0)
                predicates.add(criteriaBuilder.equal(categoryJoin.get("id"), productSearchCriteria.categoryId()));
            if(productSearchCriteria.subcategoryId() != null && productSearchCriteria.subcategoryId() > 0)
                predicates.add(criteriaBuilder.equal(subcategoryJoin.get("id"), productSearchCriteria.subcategoryId()));
           if(productSearchCriteria.unitId() != null && productSearchCriteria.unitId() > 0)
               predicates.add(criteriaBuilder.equal(unitJoin.get("id"), productSearchCriteria.unitId()));
            if (productSearchCriteria.productStockType() != null)
                predicates.add(criteriaBuilder.equal(root.get("productStockType"), productSearchCriteria.productStockType()));
            criteriaQuery.orderBy(criteriaBuilder.asc(root.get("priority")));
            return criteriaBuilder.and(predicates.toArray(new Predicate[predicates.size()]));
        };
        return productRepository.findAll(specification,pageable);
    }

    @Override
    public List<Product> findByType(ProductStockType stockType) {
        return productRepository.findByProductStockType(stockType);
    }

    @Override
    public List<Product> findStockedByCategoryAndSubcategory(Long subcategoryId, Long categoryId, Integer limit) {
       // return productRepository.findStockedByCategoryAndSubcategory(subcategoryId,categoryId,limit);
        return null;
    }

    @Override
    public Page<ProductCard> findCardByFilter(ProductCardFilter productCardFilter, Pageable pageable) {
        return productRepository.findProductCard(productCardFilter, pageable);
    }
}
