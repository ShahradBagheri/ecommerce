package com.notshahrad.ecommerce.dto.product;

import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.entity.Subcategory;
import com.notshahrad.ecommerce.entity.Unit;
import com.notshahrad.ecommerce.enums.ProductStockType;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-04-10T15:02:41+0330",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 24.0.2 (Eclipse Adoptium)"
)
@Component
public class ProductMapperImpl implements ProductMapper {

    @Override
    public ProductResponse productToProductResponse(Product product) {
        if ( product == null ) {
            return null;
        }

        Long baseUnitId = null;
        Long subCategoryId = null;
        Long priority = null;
        Long id = null;
        String name = null;
        String description = null;
        String imageUrl = null;
        ProductStockType productStockType = null;

        baseUnitId = productBaseUnitId( product );
        subCategoryId = productSubcategoryId( product );
        priority = product.getPriority();
        id = product.getId();
        name = product.getName();
        description = product.getDescription();
        imageUrl = product.getImageUrl();
        productStockType = product.getProductStockType();

        ProductResponse productResponse = new ProductResponse( id, name, description, imageUrl, baseUnitId, subCategoryId, productStockType, priority );

        return productResponse;
    }

    @Override
    public Product saveProductRequestToProduct(SaveProductRequest request) {
        if ( request == null ) {
            return null;
        }

        Product product = new Product();

        product.setBaseUnit( saveProductRequestToUnit( request ) );
        product.setSubcategory( saveProductRequestToSubcategory( request ) );
        product.setProductStockType( request.productStockType() );
        product.setPriority( request.priority() );
        product.setName( request.name() );
        product.setDescription( request.description() );
        product.setImageUrl( request.imageUrl() );

        return product;
    }

    @Override
    public Product updateProductRequestToProduct(UpdateProductRequest request) {
        if ( request == null ) {
            return null;
        }

        Product product = new Product();

        product.setBaseUnit( updateProductRequestToUnit( request ) );
        product.setSubcategory( updateProductRequestToSubcategory( request ) );
        product.setProductStockType( request.productStockType() );
        product.setPriority( request.priority() );
        product.setId( request.id() );
        product.setName( request.name() );
        product.setDescription( request.description() );
        product.setImageUrl( request.imageUrl() );

        return product;
    }

    private Long productBaseUnitId(Product product) {
        if ( product == null ) {
            return null;
        }
        Unit baseUnit = product.getBaseUnit();
        if ( baseUnit == null ) {
            return null;
        }
        Long id = baseUnit.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private Long productSubcategoryId(Product product) {
        if ( product == null ) {
            return null;
        }
        Subcategory subcategory = product.getSubcategory();
        if ( subcategory == null ) {
            return null;
        }
        Long id = subcategory.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    protected Unit saveProductRequestToUnit(SaveProductRequest saveProductRequest) {
        if ( saveProductRequest == null ) {
            return null;
        }

        Unit unit = new Unit();

        unit.setId( saveProductRequest.baseUnitId() );

        return unit;
    }

    protected Subcategory saveProductRequestToSubcategory(SaveProductRequest saveProductRequest) {
        if ( saveProductRequest == null ) {
            return null;
        }

        Subcategory subcategory = new Subcategory();

        subcategory.setId( saveProductRequest.subCategoryId() );

        return subcategory;
    }

    protected Unit updateProductRequestToUnit(UpdateProductRequest updateProductRequest) {
        if ( updateProductRequest == null ) {
            return null;
        }

        Unit unit = new Unit();

        unit.setId( updateProductRequest.baseUnitId() );

        return unit;
    }

    protected Subcategory updateProductRequestToSubcategory(UpdateProductRequest updateProductRequest) {
        if ( updateProductRequest == null ) {
            return null;
        }

        Subcategory subcategory = new Subcategory();

        subcategory.setId( updateProductRequest.subCategoryId() );

        return subcategory;
    }
}
