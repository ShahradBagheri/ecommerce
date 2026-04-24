package com.notshahrad.ecommerce.dto.productstock;

import com.notshahrad.ecommerce.entity.ProductStock;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.factory.Mappers;

@Mapper(componentModel = "spring")
public interface ProductStockMapper {

    @Mapping(target = "productId", source = "product.id")
    @Mapping(target = "productVariantId", source = "productVariant.id")
    @Mapping(target = "productName", source = "product.name")
    @Mapping(target = "productVariantName", source = "productVariant.name")
    ProductStockResponse productStockToProductStockResponse(ProductStock productStock);

    @Mapping(target = "product", ignore = true)
    @Mapping(target = "productVariant", ignore = true)
    ProductStock saveProductStockRequestToProductStock(SaveProductStockRequest request);

    @Mapping(target = "product", ignore = true)
    @Mapping(target = "productVariant", ignore = true)
    ProductStock updateProductStockRequestToProductStock(UpdateProductStockRequest request);

    @Mapping(target = "product", ignore = true)
    @Mapping(target = "productVariant", ignore = true)
    ProductStock changeProductStockRequestToProductStock(ChangeProductStockRequest request);
}
