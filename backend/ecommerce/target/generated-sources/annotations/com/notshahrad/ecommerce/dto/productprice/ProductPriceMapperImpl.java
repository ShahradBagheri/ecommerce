package com.notshahrad.ecommerce.dto.productprice;

import com.notshahrad.ecommerce.entity.ProductPrice;
import com.notshahrad.ecommerce.entity.ProductVariant;
import java.math.BigDecimal;
import java.time.LocalDate;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-04-10T16:34:32+0330",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 24.0.2 (Eclipse Adoptium)"
)
@Component
public class ProductPriceMapperImpl implements ProductPriceMapper {

    @Override
    public ProductPriceResponse productPriceToProductPriceResponse(ProductPrice productPrice) {
        if ( productPrice == null ) {
            return null;
        }

        Long variantId = null;
        String variantName = null;
        Long id = null;
        BigDecimal basePrice = null;
        BigDecimal salePrice = null;
        LocalDate startDate = null;
        LocalDate endDate = null;

        variantId = productPriceVariantId( productPrice );
        variantName = productPriceVariantName( productPrice );
        id = productPrice.getId();
        basePrice = productPrice.getBasePrice();
        salePrice = productPrice.getSalePrice();
        startDate = productPrice.getStartDate();
        endDate = productPrice.getEndDate();

        ProductPriceResponse productPriceResponse = new ProductPriceResponse( id, variantId, variantName, basePrice, salePrice, startDate, endDate );

        return productPriceResponse;
    }

    @Override
    public ProductPrice saveProductPriceRequestToProductPrice(SaveProductPriceRequest request) {
        if ( request == null ) {
            return null;
        }

        ProductPrice productPrice = new ProductPrice();

        productPrice.setVariant( saveProductPriceRequestToProductVariant( request ) );
        productPrice.setBasePrice( request.basePrice() );
        productPrice.setSalePrice( request.salePrice() );
        productPrice.setStartDate( request.startDate() );
        productPrice.setEndDate( request.endDate() );

        return productPrice;
    }

    @Override
    public ProductPrice updateProductPriceRequestToProductPrice(UpdateProductPriceRequest request) {
        if ( request == null ) {
            return null;
        }

        ProductPrice productPrice = new ProductPrice();

        productPrice.setVariant( updateProductPriceRequestToProductVariant( request ) );
        productPrice.setId( request.id() );
        productPrice.setBasePrice( request.basePrice() );
        productPrice.setSalePrice( request.salePrice() );
        productPrice.setStartDate( request.startDate() );
        productPrice.setEndDate( request.endDate() );

        return productPrice;
    }

    private Long productPriceVariantId(ProductPrice productPrice) {
        if ( productPrice == null ) {
            return null;
        }
        ProductVariant variant = productPrice.getVariant();
        if ( variant == null ) {
            return null;
        }
        Long id = variant.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String productPriceVariantName(ProductPrice productPrice) {
        if ( productPrice == null ) {
            return null;
        }
        ProductVariant variant = productPrice.getVariant();
        if ( variant == null ) {
            return null;
        }
        String name = variant.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }

    protected ProductVariant saveProductPriceRequestToProductVariant(SaveProductPriceRequest saveProductPriceRequest) {
        if ( saveProductPriceRequest == null ) {
            return null;
        }

        ProductVariant productVariant = new ProductVariant();

        productVariant.setId( saveProductPriceRequest.variantId() );

        return productVariant;
    }

    protected ProductVariant updateProductPriceRequestToProductVariant(UpdateProductPriceRequest updateProductPriceRequest) {
        if ( updateProductPriceRequest == null ) {
            return null;
        }

        ProductVariant productVariant = new ProductVariant();

        productVariant.setId( updateProductPriceRequest.variantId() );

        return productVariant;
    }
}
