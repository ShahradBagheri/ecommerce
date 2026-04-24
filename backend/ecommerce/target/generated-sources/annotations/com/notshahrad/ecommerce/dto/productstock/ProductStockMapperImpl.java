package com.notshahrad.ecommerce.dto.productstock;

import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.entity.ProductStock;
import com.notshahrad.ecommerce.entity.ProductVariant;
import java.math.BigDecimal;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-04-10T15:02:41+0330",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 24.0.2 (Eclipse Adoptium)"
)
@Component
public class ProductStockMapperImpl implements ProductStockMapper {

    @Override
    public ProductStockResponse productStockToProductStockResponse(ProductStock productStock) {
        if ( productStock == null ) {
            return null;
        }

        Long productId = null;
        Long productVariantId = null;
        String productName = null;
        String productVariantName = null;
        Long id = null;
        BigDecimal quantity = null;

        productId = productStockProductId( productStock );
        productVariantId = productStockProductVariantId( productStock );
        productName = productStockProductName( productStock );
        productVariantName = productStockProductVariantName( productStock );
        id = productStock.getId();
        quantity = productStock.getQuantity();

        ProductStockResponse productStockResponse = new ProductStockResponse( id, productId, productName, quantity, productVariantId, productVariantName );

        return productStockResponse;
    }

    @Override
    public ProductStock saveProductStockRequestToProductStock(SaveProductStockRequest request) {
        if ( request == null ) {
            return null;
        }

        ProductStock productStock = new ProductStock();

        productStock.setQuantity( request.quantity() );

        return productStock;
    }

    @Override
    public ProductStock updateProductStockRequestToProductStock(UpdateProductStockRequest request) {
        if ( request == null ) {
            return null;
        }

        ProductStock productStock = new ProductStock();

        productStock.setId( request.id() );
        productStock.setQuantity( request.quantity() );

        return productStock;
    }

    @Override
    public ProductStock changeProductStockRequestToProductStock(ChangeProductStockRequest request) {
        if ( request == null ) {
            return null;
        }

        ProductStock productStock = new ProductStock();

        productStock.setId( request.id() );

        return productStock;
    }

    private Long productStockProductId(ProductStock productStock) {
        if ( productStock == null ) {
            return null;
        }
        Product product = productStock.getProduct();
        if ( product == null ) {
            return null;
        }
        Long id = product.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private Long productStockProductVariantId(ProductStock productStock) {
        if ( productStock == null ) {
            return null;
        }
        ProductVariant productVariant = productStock.getProductVariant();
        if ( productVariant == null ) {
            return null;
        }
        Long id = productVariant.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String productStockProductName(ProductStock productStock) {
        if ( productStock == null ) {
            return null;
        }
        Product product = productStock.getProduct();
        if ( product == null ) {
            return null;
        }
        String name = product.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }

    private String productStockProductVariantName(ProductStock productStock) {
        if ( productStock == null ) {
            return null;
        }
        ProductVariant productVariant = productStock.getProductVariant();
        if ( productVariant == null ) {
            return null;
        }
        String name = productVariant.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }
}
