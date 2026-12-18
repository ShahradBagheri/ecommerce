package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.entity.Brand;
import com.notshahrad.ecommerce.repository.BrandRepository;
import com.notshahrad.ecommerce.base.BaseServiceImpl;
import com.notshahrad.ecommerce.dto.showcaseitem.ShowcaseItemSearchCriteria;
import com.notshahrad.ecommerce.entity.Category;
import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.entity.Subcategory;
import com.notshahrad.ecommerce.entity.ShowcaseItem;
import com.notshahrad.ecommerce.repository.CategoryRepository;
import com.notshahrad.ecommerce.repository.ProductRepository;
import com.notshahrad.ecommerce.repository.ShowcaseItemRepository;
import com.notshahrad.ecommerce.repository.SubcategoryRepository;
import com.notshahrad.ecommerce.service.ShowcaseItemService;
import com.notshahrad.ecommerce.util.FileStorageService;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class ShowcaseItemServiceImpl extends BaseServiceImpl<ShowcaseItem, Long> implements ShowcaseItemService {

    private final ShowcaseItemRepository showcaseItemRepository;
    private final BrandRepository brandRepository;
    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final SubcategoryRepository subcategoryRepository;
    private final FileStorageService fileStorageService;

    @Autowired
    protected ShowcaseItemServiceImpl(ShowcaseItemRepository showcaseItemRepository,
                                      BrandRepository brandRepository,
                                      ProductRepository productRepository,
                                      CategoryRepository categoryRepository,
                                      SubcategoryRepository subcategoryRepository,
                                      FileStorageService fileStorageService) {
        super(showcaseItemRepository);
        this.showcaseItemRepository = showcaseItemRepository;
        this.brandRepository = brandRepository;
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.subcategoryRepository = subcategoryRepository;
        this.fileStorageService = fileStorageService;
    }

    @Override
    public ShowcaseItem save(ShowcaseItem showcaseItem) {
        showcaseItem.setCaption(normalizeCaption(showcaseItem.getCaption()));
        resolveDestination(showcaseItem, showcaseItem);
        return showcaseItemRepository.save(showcaseItem);
    }

    private String normalizeCaption(String caption) {
        if (caption == null || caption.isBlank()) return null;
        if (caption.strip().length() > 255) throw new IllegalArgumentException("Caption exceeds 255 characters");
        return caption.strip();
    }

    private void resolveDestination(ShowcaseItem source, ShowcaseItem target) {
        if (source.getProduct() == null && source.getBrand() == null
                && source.getCategory() == null && source.getSubcategory() == null) {
            throw new IllegalArgumentException("Select a showcase destination");
        }
        if (source.getBrand() != null && source.getProduct() != null) {
            throw new IllegalArgumentException("Select a product or a brand");
        }
        target.setProduct(source.getProduct() == null ? null :
                productRepository.findById(source.getProduct().getId())
                        .orElseThrow(() -> new IllegalArgumentException("Product not found")));
        target.setBrand(source.getBrand() == null ? null :
                brandRepository.findById(source.getBrand().getId())
                        .orElseThrow(() -> new IllegalArgumentException("Brand not found")));
        target.setCategory(source.getCategory() == null ? null :
                categoryRepository.findById(source.getCategory().getId())
                        .orElseThrow(() -> new IllegalArgumentException("Category not found")));
        target.setSubcategory(source.getSubcategory() == null ? null :
                subcategoryRepository.findById(source.getSubcategory().getId())
                        .orElseThrow(() -> new IllegalArgumentException("Subcategory not found")));
    }

    @Override
    public ShowcaseItem update(ShowcaseItem showcaseItem) {
        if (showcaseItem.getId() == null) {
            throw new IllegalArgumentException("ShowcaseItem id is required for update");
        }

        ShowcaseItem existing = showcaseItemRepository.findById(showcaseItem.getId())
                .orElseThrow(() -> new IllegalArgumentException("ShowcaseItem not found"));

        // A supplied destination replaces the old links. Image-only edits keep them.
        if (showcaseItem.getProduct() != null || showcaseItem.getBrand() != null
                || showcaseItem.getCategory() != null || showcaseItem.getSubcategory() != null) {
            if (showcaseItem.getCategory() == null || existing.getCategory() == null
                    || !showcaseItem.getCategory().getId().equals(existing.getCategory().getId())
                    || showcaseItem.getSubcategory() != null || showcaseItem.getProduct() != null
                    || showcaseItem.getBrand() != null) {
                existing.setSubcategoryIds(null);
            }
            resolveDestination(showcaseItem, existing);
        }

        if (showcaseItem.getCaption() != null) {
            existing.setCaption(normalizeCaption(showcaseItem.getCaption()));
        }

        if (showcaseItem.getImageUrl() != null && !showcaseItem.getImageUrl().equals(existing.getImageUrl())) {
            fileStorageService.deleteFile(existing.getImageUrl());
            existing.setImageUrl(showcaseItem.getImageUrl());
        }


        if (showcaseItem.getMini() != null) {
            existing.setMini(showcaseItem.getMini());
        }

        if (showcaseItem.getPriority() != null) {
            existing.setPriority(showcaseItem.getPriority());
        }

        return showcaseItemRepository.save(existing);
    }

    @Override
    public Page<ShowcaseItem> criteriaSearch(ShowcaseItemSearchCriteria criteria, Pageable pageable) {
        Specification<ShowcaseItem> specification = (root, query, criteriaBuilder) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (criteria.brandName() != null && !criteria.brandName().isBlank()) {
                Join<ShowcaseItem, Brand> brand = root.join("brand");
                predicates.add(criteriaBuilder.like(criteriaBuilder.lower(brand.get("name")),
                        "%" + criteria.brandName().toLowerCase() + "%"));
            }

            if (criteria.productName() != null && !criteria.productName().isBlank()) {
                Join<ShowcaseItem, Product> productJoin = root.join("product");
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(productJoin.get("name")),
                        "%" + criteria.productName().toLowerCase() + "%"
                ));
            }

            if (criteria.categoryName() != null && !criteria.categoryName().isBlank()) {
                Join<ShowcaseItem, Category> categoryJoin = root.join("category", JoinType.LEFT);
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(categoryJoin.get("name")),
                        "%" + criteria.categoryName().toLowerCase() + "%"
                ));
            }

            if (criteria.subcategoryName() != null && !criteria.subcategoryName().isBlank()) {
                Join<ShowcaseItem, Subcategory> subcategoryJoin = root.join("subcategory", JoinType.LEFT);
                predicates.add(criteriaBuilder.like(
                        criteriaBuilder.lower(subcategoryJoin.get("name")),
                        "%" + criteria.subcategoryName().toLowerCase() + "%"
                ));
            }

            if (criteria.mini() != null) {
                predicates.add(criteriaBuilder.equal(root.get("mini"), criteria.mini()));
            }

            return predicates.isEmpty() ? null : criteriaBuilder.and(predicates.toArray(new Predicate[0]));
        };

        return showcaseItemRepository.findAll(specification, pageable);
    }

    @Override
    public List<ShowcaseItem> findByMini(Boolean mini) {
        return showcaseItemRepository.findByMini(mini);
    }

    @Override
    public void deleteById(Long id) {
        ShowcaseItem existing = showcaseItemRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("ShowcaseItem not found"));
        if (existing.getImageUrl() != null) {
            fileStorageService.deleteFile(existing.getImageUrl());
        }
        showcaseItemRepository.deleteById(id);
    }
}
