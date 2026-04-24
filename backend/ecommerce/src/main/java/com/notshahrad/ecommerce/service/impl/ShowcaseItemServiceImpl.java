package com.notshahrad.ecommerce.service.impl;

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
    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final SubcategoryRepository subcategoryRepository;
    private final FileStorageService fileStorageService;

    @Autowired
    protected ShowcaseItemServiceImpl(ShowcaseItemRepository showcaseItemRepository,
                                      ProductRepository productRepository,
                                      CategoryRepository categoryRepository,
                                      SubcategoryRepository subcategoryRepository,
                                      FileStorageService fileStorageService) {
        super(showcaseItemRepository);
        this.showcaseItemRepository = showcaseItemRepository;
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.subcategoryRepository = subcategoryRepository;
        this.fileStorageService = fileStorageService;
    }

    @Override
    public ShowcaseItem save(ShowcaseItem showcaseItem) {
        if (showcaseItem.getProduct() == null || showcaseItem.getProduct().getId() == null) {
            throw new IllegalArgumentException("Product is required");
        }

        Product product = productRepository.findById(showcaseItem.getProduct().getId())
                .orElseThrow(() -> new IllegalArgumentException("Product not found"));

        showcaseItem.setProduct(product);

        if (showcaseItem.getCategory() != null) {
            if (showcaseItem.getCategory().getId() == null) {
                throw new IllegalArgumentException("Category id is required");
            }
            Category category = categoryRepository.findById(showcaseItem.getCategory().getId())
                    .orElseThrow(() -> new IllegalArgumentException("Category not found"));
            showcaseItem.setCategory(category);
        }

        if (showcaseItem.getSubcategory() != null) {
            if (showcaseItem.getSubcategory().getId() == null) {
                throw new IllegalArgumentException("Subcategory id is required");
            }
            Subcategory subcategory = subcategoryRepository.findById(showcaseItem.getSubcategory().getId())
                    .orElseThrow(() -> new IllegalArgumentException("Subcategory not found"));
            showcaseItem.setSubcategory(subcategory);
        }

        return showcaseItemRepository.save(showcaseItem);
    }

    @Override
    public ShowcaseItem update(ShowcaseItem showcaseItem) {
        if (showcaseItem.getId() == null) {
            throw new IllegalArgumentException("ShowcaseItem id is required for update");
        }

        ShowcaseItem existing = showcaseItemRepository.findById(showcaseItem.getId())
                .orElseThrow(() -> new IllegalArgumentException("ShowcaseItem not found"));

        if (showcaseItem.getProduct() != null) {
            if (showcaseItem.getProduct().getId() == null) {
                throw new IllegalArgumentException("Product id is required");
            }
            Product product = productRepository.findById(showcaseItem.getProduct().getId())
                    .orElseThrow(() -> new IllegalArgumentException("Product not found"));
            existing.setProduct(product);
        }

        if (showcaseItem.getCategory() != null) {
            if (showcaseItem.getCategory().getId() == null) {
                throw new IllegalArgumentException("Category id is required");
            }
            Category category = categoryRepository.findById(showcaseItem.getCategory().getId())
                    .orElseThrow(() -> new IllegalArgumentException("Category not found"));
            existing.setCategory(category);
        }

        if (showcaseItem.getSubcategory() != null) {
            if (showcaseItem.getSubcategory().getId() == null) {
                throw new IllegalArgumentException("Subcategory id is required");
            }
            Subcategory subcategory = subcategoryRepository.findById(showcaseItem.getSubcategory().getId())
                    .orElseThrow(() -> new IllegalArgumentException("Subcategory not found"));
            existing.setSubcategory(subcategory);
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
