package com.notshahrad.ecommerce.dto.productvariant;

import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.entity.ProductVariant;
import com.notshahrad.ecommerce.entity.Unit;
import com.notshahrad.ecommerce.enums.ProductStockType;
import java.math.BigDecimal;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-04-10T15:02:41+0330",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 24.0.2 (Eclipse Adoptium)"
)
@Component
public class ProductVariantMapperImpl implements ProductVariantMapper {

    @Override
    public ProductVariantResponse productVariantToProductVariantResponse(ProductVariant productVariant) {
        if ( productVariant == null ) {
            return null;
        }

        Long productId = null;
        Long unitId = null;
        String productName = null;
        ProductStockType productStockType = null;
        Long id = null;
        String name = null;
        BigDecimal amount = null;
        BigDecimal baseUnitAmount = null;

        productId = productVariantProductId( productVariant );
        unitId = productVariantUnitId( productVariant );
        productName = productVariantProductName( productVariant );
        productStockType = productVariantProductProductStockType( productVariant );
        id = productVariant.getId();
        name = productVariant.getName();
        amount = productVariant.getAmount();
        baseUnitAmount = productVariant.getBaseUnitAmount();

        ProductVariantResponse productVariantResponse = new ProductVariantResponse( id, name, productId, productName, amount, unitId, baseUnitAmount, productStockType );

        return productVariantResponse;
    }

    @Override
    public ProductVariant saveProductVariantRequestToProductVariant(SaveProductVariantRequest request) {
        if ( request == null ) {
            return null;
        }

        ProductVariant productVariant = new ProductVariant();

        productVariant.setProduct( saveProductVariantRequestToProduct( request ) );
        productVariant.setUnit( saveProductVariantRequestToUnit( request ) );
        productVariant.setName( request.name() );
        productVariant.setAmount( request.amount() );
        productVariant.setBaseUnitAmount( request.baseUnitAmount() );

        return productVariant;
    }

    @Override
    public ProductVariant updateProductVariantRequestToProductVariant(UpdateProductVariantRequest request) {
        if ( request == null ) {
            return null;
        }

        ProductVariant productVariant = new ProductVariant();

        productVariant.setProduct( updateProductVariantRequestToProduct( request ) );
        productVariant.setUnit( updateProductVariantRequestToUnit( request ) );
        productVariant.setId( request.id() );
        productVariant.setName( request.name() );
        productVariant.setAmount( request.amount() );
        productVariant.setBaseUnitAmount( request.baseUnitAmount() );

        return productVariant;
    }

    private Long productVariantProductId(ProductVariant productVariant) {
        if ( productVariant == null ) {
            return null;
        }
        Product product = productVariant.getProduct();
        if ( product == null ) {
            return null;
        }
        Long id = product.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private Long productVariantUnitId(ProductVariant productVariant) {
        if ( productVariant == null ) {
            return null;
        }
        Unit unit = productVariant.getUnit();
        if ( unit == null ) {
            return null;
        }
        Long id = unit.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String productVariantProductName(ProductVariant productVariant) {
        if ( productVariant == null ) {
            return null;
        }
        Product product = productVariant.getProduct();
        if ( product == null ) {
            return null;
        }
        String name = product.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }

    private ProductStockType productVariantProductProductStockType(ProductVariant productVariant) {
        if ( productVariant == null ) {
            return null;
        }
        Product product = productVariant.getProduct();
        if ( product == null ) {
            return null;
        }
        ProductStockType productStockType = product.getProductStockType();
        if ( productStockType == null ) {
            return null;
        }
        return productStockType;
    }

    protected Product saveProductVariantRequestToProduct(SaveProductVariantRequest saveProductVariantRequest) {
        if ( saveProductVariantRequest == null ) {
            return null;
        }

        Product product = new Product();

        product.setId( saveProductVariantRequest.productId() );

        return product;
    }

    protected Unit saveProductVariantRequestToUnit(SaveProductVariantRequest saveProductVariantRequest) {
        if ( saveProductVariantRequest == null ) {
            return null;
        }

        Unit unit = new Unit();

        unit.setId( saveProductVariantRequest.unitId() );

        return unit;
    }

    protected Product updateProductVariantRequestToProduct(UpdateProductVariantRequest updateProductVariantRequest) {
        if ( updateProductVariantRequest == null ) {
            return null;
        }

        Product product = new Product();

        product.setId( updateProductVariantRequest.productId() );

        return product;
    }

    protected Unit updateProductVariantRequestToUnit(UpdateProductVariantRequest updateProductVariantRequest) {
        if ( updateProductVariantRequest == null ) {
            return null;
        }

        Unit unit = new Unit();

        unit.setId( updateProductVariantRequest.unitId() );

        return unit;
    }
}
