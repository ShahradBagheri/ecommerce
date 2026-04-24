package com.notshahrad.ecommerce.dto.stockmovement;

import com.notshahrad.ecommerce.entity.MovementType;
import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.entity.ProductVariant;
import com.notshahrad.ecommerce.entity.StockMovement;
import java.math.BigDecimal;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-04-10T15:02:41+0330",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 24.0.2 (Eclipse Adoptium)"
)
@Component
public class StockMovementMapperImpl implements StockMovementMapper {

    @Override
    public StockMovementResponse stockMovementToStockMovementResponse(StockMovement stockMovement) {
        if ( stockMovement == null ) {
            return null;
        }

        Long productId = null;
        String productName = null;
        Long productVariantId = null;
        String productVariantName = null;
        Long movementTypeId = null;
        Long id = null;
        BigDecimal moveAmount = null;

        productId = stockMovementProductId( stockMovement );
        productName = stockMovementProductName( stockMovement );
        productVariantId = stockMovementVariantId( stockMovement );
        productVariantName = stockMovementVariantName( stockMovement );
        movementTypeId = stockMovementMovementTypeId( stockMovement );
        id = stockMovement.getId();
        moveAmount = stockMovement.getMoveAmount();

        StockMovementResponse stockMovementResponse = new StockMovementResponse( id, productId, productName, productVariantId, productVariantName, moveAmount, movementTypeId );

        return stockMovementResponse;
    }

    @Override
    public StockMovement saveStockMovementRequestToStockMovement(SaveStockMovementRequest request) {
        if ( request == null ) {
            return null;
        }

        StockMovement stockMovement = new StockMovement();

        stockMovement.setMoveAmount( request.moveAmount() );

        return stockMovement;
    }

    @Override
    public StockMovement updateStockMovementRequestToStockMovement(UpdateStockMovementRequest request) {
        if ( request == null ) {
            return null;
        }

        StockMovement stockMovement = new StockMovement();

        stockMovement.setId( request.id() );
        stockMovement.setMoveAmount( request.moveAmount() );

        return stockMovement;
    }

    private Long stockMovementProductId(StockMovement stockMovement) {
        if ( stockMovement == null ) {
            return null;
        }
        Product product = stockMovement.getProduct();
        if ( product == null ) {
            return null;
        }
        Long id = product.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String stockMovementProductName(StockMovement stockMovement) {
        if ( stockMovement == null ) {
            return null;
        }
        Product product = stockMovement.getProduct();
        if ( product == null ) {
            return null;
        }
        String name = product.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }

    private Long stockMovementVariantId(StockMovement stockMovement) {
        if ( stockMovement == null ) {
            return null;
        }
        ProductVariant variant = stockMovement.getVariant();
        if ( variant == null ) {
            return null;
        }
        Long id = variant.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String stockMovementVariantName(StockMovement stockMovement) {
        if ( stockMovement == null ) {
            return null;
        }
        ProductVariant variant = stockMovement.getVariant();
        if ( variant == null ) {
            return null;
        }
        String name = variant.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }

    private Long stockMovementMovementTypeId(StockMovement stockMovement) {
        if ( stockMovement == null ) {
            return null;
        }
        MovementType movementType = stockMovement.getMovementType();
        if ( movementType == null ) {
            return null;
        }
        Long id = movementType.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }
}
