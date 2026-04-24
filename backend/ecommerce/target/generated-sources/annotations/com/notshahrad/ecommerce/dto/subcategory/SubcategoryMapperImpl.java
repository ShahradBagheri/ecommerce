package com.notshahrad.ecommerce.dto.subcategory;

import com.notshahrad.ecommerce.entity.Category;
import com.notshahrad.ecommerce.entity.Subcategory;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-04-10T15:02:41+0330",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 24.0.2 (Eclipse Adoptium)"
)
@Component
public class SubcategoryMapperImpl implements SubcategoryMapper {

    @Override
    public SubcategoryResponse subcategoryToSubcategoryResponse(Subcategory subcategory) {
        if ( subcategory == null ) {
            return null;
        }

        Long categoryId = null;
        Long priority = null;
        Long id = null;
        String name = null;

        categoryId = subcategoryCategoryId( subcategory );
        priority = subcategory.getPriority();
        id = subcategory.getId();
        name = subcategory.getName();

        SubcategoryResponse subcategoryResponse = new SubcategoryResponse( id, name, categoryId, priority );

        return subcategoryResponse;
    }

    @Override
    public Subcategory saveSubcategoryRequestToSubcategory(SaveSubcategoryRequest request) {
        if ( request == null ) {
            return null;
        }

        Subcategory subcategory = new Subcategory();

        subcategory.setCategory( saveSubcategoryRequestToCategory( request ) );
        subcategory.setPriority( request.priority() );
        subcategory.setName( request.name() );

        return subcategory;
    }

    @Override
    public Subcategory updateSubcategoryRequestToSubcategory(UpdateSubcategoryRequest request) {
        if ( request == null ) {
            return null;
        }

        Subcategory subcategory = new Subcategory();

        subcategory.setCategory( updateSubcategoryRequestToCategory( request ) );
        subcategory.setPriority( request.priority() );
        subcategory.setId( request.id() );
        subcategory.setName( request.name() );

        return subcategory;
    }

    private Long subcategoryCategoryId(Subcategory subcategory) {
        if ( subcategory == null ) {
            return null;
        }
        Category category = subcategory.getCategory();
        if ( category == null ) {
            return null;
        }
        Long id = category.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    protected Category saveSubcategoryRequestToCategory(SaveSubcategoryRequest saveSubcategoryRequest) {
        if ( saveSubcategoryRequest == null ) {
            return null;
        }

        Category category = new Category();

        category.setId( saveSubcategoryRequest.categoryId() );

        return category;
    }

    protected Category updateSubcategoryRequestToCategory(UpdateSubcategoryRequest updateSubcategoryRequest) {
        if ( updateSubcategoryRequest == null ) {
            return null;
        }

        Category category = new Category();

        category.setId( updateSubcategoryRequest.categoryId() );

        return category;
    }
}
