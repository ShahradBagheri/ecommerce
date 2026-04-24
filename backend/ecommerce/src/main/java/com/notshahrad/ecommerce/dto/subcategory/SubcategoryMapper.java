package com.notshahrad.ecommerce.dto.subcategory;

import com.notshahrad.ecommerce.entity.Subcategory;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.factory.Mappers;

@Mapper(componentModel = "spring")
public interface SubcategoryMapper {

    SubcategoryMapper INSTANCE = Mappers.getMapper(SubcategoryMapper.class);

    @Mapping(target = "categoryId", source = "category.id")
    @Mapping(target = "priority", source = "priority")
    SubcategoryResponse subcategoryToSubcategoryResponse(Subcategory subcategory);

    @Mapping(target = "category.id", source = "categoryId")
    @Mapping(target = "priority", source = "priority")
    Subcategory saveSubcategoryRequestToSubcategory(SaveSubcategoryRequest request);

    @Mapping(target = "category.id", source = "categoryId")
    @Mapping(target = "priority", source = "priority")
    Subcategory updateSubcategoryRequestToSubcategory(UpdateSubcategoryRequest request);
}
