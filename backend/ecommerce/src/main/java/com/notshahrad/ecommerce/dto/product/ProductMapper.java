package com.notshahrad.ecommerce.dto.product;

import com.notshahrad.ecommerce.entity.Product;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.factory.Mappers;

@Mapper(componentModel = "spring")
public interface ProductMapper {

    ProductMapper INSTANCE = Mappers.getMapper(ProductMapper.class);

    @Mapping(target = "baseUnitId", source = "baseUnit.id")
    @Mapping(target = "subCategoryId", source = "subcategory.id")
    @Mapping(target = "priority", source = "priority")
    ProductResponse productToProductResponse(Product product);

    @Mapping(target = "baseUnit.id", source = "baseUnitId")
    @Mapping(target = "subcategory.id", source = "subCategoryId")
    @Mapping(target = "productStockType", source = "productStockType")
    @Mapping(target = "priority", source = "priority")
    Product saveProductRequestToProduct(SaveProductRequest request);

    @Mapping(target = "baseUnit.id", source = "baseUnitId")
    @Mapping(target = "subcategory.id", source = "subCategoryId")
    @Mapping(target = "productStockType", source = "productStockType")
    @Mapping(target = "priority", source = "priority")
    Product updateProductRequestToProduct(UpdateProductRequest request);
}
