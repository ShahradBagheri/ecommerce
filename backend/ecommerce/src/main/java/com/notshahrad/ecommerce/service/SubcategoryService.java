package com.notshahrad.ecommerce.service;

import com.notshahrad.ecommerce.base.BaseService;
import com.notshahrad.ecommerce.entity.Category;
import com.notshahrad.ecommerce.entity.Subcategory;

import java.util.List;

public interface SubcategoryService extends BaseService<Subcategory,Long>{
    Subcategory save(Subcategory subcategory);

    Subcategory update(Subcategory subcategory);

    List<Subcategory> findAllByPriorityAsc();
}
