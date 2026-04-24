package com.notshahrad.ecommerce.service;

import com.notshahrad.ecommerce.base.BaseService;
import com.notshahrad.ecommerce.entity.Category;

import java.util.List;

public interface CategoryService extends BaseService<Category,Long> {
    Category save(Category category);

    Category update(Category category);

    List<Category> findAllByPriorityAsc();
}
