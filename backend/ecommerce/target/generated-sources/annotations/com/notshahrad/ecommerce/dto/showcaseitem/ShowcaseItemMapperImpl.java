package com.notshahrad.ecommerce.dto.showcaseitem;

import com.notshahrad.ecommerce.entity.Category;
import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.entity.ShowcaseItem;
import com.notshahrad.ecommerce.entity.Subcategory;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-04-10T15:02:41+0330",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 24.0.2 (Eclipse Adoptium)"
)
@Component
public class ShowcaseItemMapperImpl implements ShowcaseItemMapper {

    @Override
    public ShowcaseItem saveShowcaseItemRequestToShowcaseItem(SaveShowcaseItemRequest request) {
        if ( request == null ) {
            return null;
        }

        ShowcaseItem showcaseItem = new ShowcaseItem();

        showcaseItem.setProduct( map( request.productId() ) );
        showcaseItem.setCategory( mapCategory( request.categoryId() ) );
        showcaseItem.setSubcategory( mapSubcategory( request.subcategoryId() ) );
        showcaseItem.setImageUrl( request.imageUrl() );
        showcaseItem.setMini( request.mini() );
        showcaseItem.setPriority( request.priority() );

        return showcaseItem;
    }

    @Override
    public ShowcaseItem updateShowcaseItemRequestToShowcaseItem(UpdateShowcaseItemRequest request) {
        if ( request == null ) {
            return null;
        }

        ShowcaseItem showcaseItem = new ShowcaseItem();

        showcaseItem.setProduct( map( request.productId() ) );
        showcaseItem.setCategory( mapCategory( request.categoryId() ) );
        showcaseItem.setSubcategory( mapSubcategory( request.subcategoryId() ) );
        showcaseItem.setId( request.id() );
        showcaseItem.setImageUrl( request.imageUrl() );
        showcaseItem.setMini( request.mini() );
        showcaseItem.setPriority( request.priority() );

        return showcaseItem;
    }

    @Override
    public ShowcaseItemResponse showcaseItemToShowcaseItemResponse(ShowcaseItem showcaseItem) {
        if ( showcaseItem == null ) {
            return null;
        }

        Long productId = null;
        Long categoryId = null;
        Long subcategoryId = null;
        String productName = null;
        String categoryName = null;
        String subcategoryName = null;
        Long id = null;
        String imageUrl = null;
        Boolean mini = null;
        Long priority = null;

        productId = showcaseItemProductId( showcaseItem );
        categoryId = showcaseItemCategoryId( showcaseItem );
        subcategoryId = showcaseItemSubcategoryId( showcaseItem );
        productName = showcaseItemProductName( showcaseItem );
        categoryName = showcaseItemCategoryName( showcaseItem );
        subcategoryName = showcaseItemSubcategoryName( showcaseItem );
        id = showcaseItem.getId();
        imageUrl = showcaseItem.getImageUrl();
        mini = showcaseItem.getMini();
        priority = showcaseItem.getPriority();

        ShowcaseItemResponse showcaseItemResponse = new ShowcaseItemResponse( id, productId, productName, categoryId, categoryName, subcategoryId, subcategoryName, imageUrl, mini, priority );

        return showcaseItemResponse;
    }

    private Long showcaseItemProductId(ShowcaseItem showcaseItem) {
        if ( showcaseItem == null ) {
            return null;
        }
        Product product = showcaseItem.getProduct();
        if ( product == null ) {
            return null;
        }
        Long id = product.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private Long showcaseItemCategoryId(ShowcaseItem showcaseItem) {
        if ( showcaseItem == null ) {
            return null;
        }
        Category category = showcaseItem.getCategory();
        if ( category == null ) {
            return null;
        }
        Long id = category.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private Long showcaseItemSubcategoryId(ShowcaseItem showcaseItem) {
        if ( showcaseItem == null ) {
            return null;
        }
        Subcategory subcategory = showcaseItem.getSubcategory();
        if ( subcategory == null ) {
            return null;
        }
        Long id = subcategory.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String showcaseItemProductName(ShowcaseItem showcaseItem) {
        if ( showcaseItem == null ) {
            return null;
        }
        Product product = showcaseItem.getProduct();
        if ( product == null ) {
            return null;
        }
        String name = product.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }

    private String showcaseItemCategoryName(ShowcaseItem showcaseItem) {
        if ( showcaseItem == null ) {
            return null;
        }
        Category category = showcaseItem.getCategory();
        if ( category == null ) {
            return null;
        }
        String name = category.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }

    private String showcaseItemSubcategoryName(ShowcaseItem showcaseItem) {
        if ( showcaseItem == null ) {
            return null;
        }
        Subcategory subcategory = showcaseItem.getSubcategory();
        if ( subcategory == null ) {
            return null;
        }
        String name = subcategory.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }
}
