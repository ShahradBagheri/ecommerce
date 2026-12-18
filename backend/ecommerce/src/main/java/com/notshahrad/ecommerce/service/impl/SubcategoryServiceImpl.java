package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.base.BaseServiceImpl;
import com.notshahrad.ecommerce.dto.subcategory.SubcategoryMapper;
import com.notshahrad.ecommerce.entity.Subcategory;
import com.notshahrad.ecommerce.repository.SubcategoryRepository;
import com.notshahrad.ecommerce.service.CategoryService;
import com.notshahrad.ecommerce.service.SubcategoryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class SubcategoryServiceImpl extends BaseServiceImpl<Subcategory,Long> implements SubcategoryService {

    private final SubcategoryRepository subCategoryRepository;
    private final SubcategoryMapper subcategoryMapper;

    public SubcategoryServiceImpl(SubcategoryRepository subCategoryRepository,
                                  CategoryService categoryService,
                                  SubcategoryMapper subcategoryMapper) {
        super(subCategoryRepository);
        this.subCategoryRepository = subCategoryRepository;
        this.subcategoryMapper = subcategoryMapper;
    }

    @Override
    public Subcategory save(Subcategory subcategory) {
        return subCategoryRepository.save(subcategory);
    }

    @Override
    public Subcategory update(Subcategory subcategory) {
        if (subcategory.getId() == null) {
            throw new IllegalArgumentException("Subcategory id is required for update");
        }
        Subcategory existing = subCategoryRepository.findById(subcategory.getId())
                .orElseThrow(() -> new IllegalArgumentException("Subcategory not found"));
        subcategory.setFood(existing.getFood());
        return subCategoryRepository.save(subcategory);
    }

    @Override
    public List<Subcategory> findAllByPriorityAsc() {
        return subCategoryRepository.findAllByOrderByPriorityAsc();
    }
}
