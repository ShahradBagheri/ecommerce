package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.base.BaseServiceImpl;
import com.notshahrad.ecommerce.dto.category.CategoryMapper;
import com.notshahrad.ecommerce.entity.Category;
import com.notshahrad.ecommerce.repository.CategoryRepository;
import com.notshahrad.ecommerce.service.CategoryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CategoryServiceImpl extends BaseServiceImpl<Category,Long> implements CategoryService {

    private final CategoryRepository categoryRepository;
    private final CategoryMapper categoryMapper;

    @Autowired
    protected CategoryServiceImpl(CategoryRepository categoryRepository,
                                  CategoryMapper categoryMapper) {
        super(categoryRepository);
        this.categoryRepository = categoryRepository;
        this.categoryMapper = categoryMapper;
    }

    @Override
    public Category save(Category category) {
        return categoryRepository.save(category);
    }

    @Override
    public Category update(Category category) {
        if (category.getId() == null) {
            throw new IllegalArgumentException("Category id is required for update");
        }
        categoryRepository.findById(category.getId()).orElseThrow(() -> new IllegalArgumentException("Category not found"));
        return categoryRepository.save(category);
    }

    @Override
    public List<Category> findAllByPriorityAsc() {
        return categoryRepository.findAllByOrderByPriorityAsc();
    }
}
