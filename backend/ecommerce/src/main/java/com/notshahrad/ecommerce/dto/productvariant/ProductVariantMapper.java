package com.notshahrad.ecommerce.dto.productvariant;

import com.notshahrad.ecommerce.entity.ProductVariant;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.factory.Mappers;

@Mapper(componentModel = "spring")
public interface ProductVariantMapper {

    @Mapping(target = "productId", source = "product.id")
    @Mapping(target = "unitId", source = "unit.id")
    @Mapping(target = "productName", source = "product.name")
    @Mapping(target = "productStockType", source = "product.productStockType")
    ProductVariantResponse productVariantToProductVariantResponse(ProductVariant productVariant);

    @Mapping(target = "product.id", source = "productId")
    @Mapping(target = "unit.id", source = "unitId")
    ProductVariant saveProductVariantRequestToProductVariant(SaveProductVariantRequest request);

    @Mapping(target = "product.id", source = "productId")
    @Mapping(target = "unit.id", source = "unitId")
    ProductVariant updateProductVariantRequestToProductVariant(UpdateProductVariantRequest request);
}
