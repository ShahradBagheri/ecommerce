package com.notshahrad.ecommerce.dto.stockmovement;

import com.notshahrad.ecommerce.entity.StockMovement;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.factory.Mappers;

@Mapper(componentModel = "spring")
public interface StockMovementMapper {

    StockMovementMapper INSTANCE = Mappers.getMapper(StockMovementMapper.class);

    @Mapping(target = "productId", source = "product.id")
    @Mapping(target = "productName", source = "product.name")
    @Mapping(target = "productVariantId", source = "variant.id")
    @Mapping(target = "productVariantName", source = "variant.name")
    @Mapping(target = "movementTypeId", source = "movementType.id")
    StockMovementResponse stockMovementToStockMovementResponse(StockMovement stockMovement);

    @Mapping(target = "product", ignore = true)
    @Mapping(target = "variant", ignore = true)
    @Mapping(target = "movementType", ignore = true)
    StockMovement saveStockMovementRequestToStockMovement(SaveStockMovementRequest request);

    @Mapping(target = "product", ignore = true)
    @Mapping(target = "variant", ignore = true)
    @Mapping(target = "movementType", ignore = true)
    StockMovement updateStockMovementRequestToStockMovement(UpdateStockMovementRequest request);
}
