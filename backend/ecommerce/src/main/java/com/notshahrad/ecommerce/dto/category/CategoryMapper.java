package com.notshahrad.ecommerce.dto.category;

import com.notshahrad.ecommerce.entity.Category;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface CategoryMapper {

    @Mapping(target = "priority", source = "priority")
    CategoryResponse categoryToCategoryResponse(Category category);

    @Mapping(target = "priority", source = "priority")
    Category saveCategoryRequestToCategory(SaveCategoryRequest saveCategoryRequest);

    @Mapping(target = "priority", source = "priority")
    Category updateCategoryRequestToCategory(UpdateCategoryRequest updateCategoryRequest);

}
