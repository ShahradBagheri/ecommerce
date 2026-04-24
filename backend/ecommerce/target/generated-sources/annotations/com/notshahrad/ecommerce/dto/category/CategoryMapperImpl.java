package com.notshahrad.ecommerce.dto.category;

import com.notshahrad.ecommerce.dto.subcategory.SubcategoryResponse;
import com.notshahrad.ecommerce.entity.Category;
import com.notshahrad.ecommerce.entity.Subcategory;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-04-10T15:02:41+0330",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 24.0.2 (Eclipse Adoptium)"
)
@Component
public class CategoryMapperImpl implements CategoryMapper {

    @Override
    public CategoryResponse categoryToCategoryResponse(Category category) {
        if ( category == null ) {
            return null;
        }

        Long priority = null;
        Long id = null;
        String name = null;
        List<SubcategoryResponse> subcategories = null;

        priority = category.getPriority();
        id = category.getId();
        name = category.getName();
        subcategories = subcategoryListToSubcategoryResponseList( category.getSubcategories() );

        CategoryResponse categoryResponse = new CategoryResponse( id, name, subcategories, priority );

        return categoryResponse;
    }

    @Override
    public Category saveCategoryRequestToCategory(SaveCategoryRequest saveCategoryRequest) {
        if ( saveCategoryRequest == null ) {
            return null;
        }

        Category category = new Category();

        category.setPriority( saveCategoryRequest.priority() );
        category.setName( saveCategoryRequest.name() );

        return category;
    }

    @Override
    public Category updateCategoryRequestToCategory(UpdateCategoryRequest updateCategoryRequest) {
        if ( updateCategoryRequest == null ) {
            return null;
        }

        Category category = new Category();

        category.setPriority( updateCategoryRequest.priority() );
        category.setId( updateCategoryRequest.id() );
        category.setName( updateCategoryRequest.name() );

        return category;
    }

    protected SubcategoryResponse subcategoryToSubcategoryResponse(Subcategory subcategory) {
        if ( subcategory == null ) {
            return null;
        }

        Long id = null;
        String name = null;
        Long priority = null;

        id = subcategory.getId();
        name = subcategory.getName();
        priority = subcategory.getPriority();

        Long categoryId = null;

        SubcategoryResponse subcategoryResponse = new SubcategoryResponse( id, name, categoryId, priority );

        return subcategoryResponse;
    }

    protected List<SubcategoryResponse> subcategoryListToSubcategoryResponseList(List<Subcategory> list) {
        if ( list == null ) {
            return null;
        }

        List<SubcategoryResponse> list1 = new ArrayList<SubcategoryResponse>( list.size() );
        for ( Subcategory subcategory : list ) {
            list1.add( subcategoryToSubcategoryResponse( subcategory ) );
        }

        return list1;
    }
}
