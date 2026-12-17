package com.notshahrad.ecommerce.dto.product;

import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.util.ProductDescription;
import com.notshahrad.ecommerce.entity.ProductPrice;
import com.notshahrad.ecommerce.entity.ProductStock;
import com.notshahrad.ecommerce.entity.ProductVariant;
import com.notshahrad.ecommerce.dto.productvariant.ProductVariantDetailsResponse;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.factory.Mappers;

import java.math.BigDecimal;
import java.time.LocalDate;

@Mapper(componentModel = "spring", imports = ProductDescription.class)
public interface ProductMapper {

    ProductMapper INSTANCE = Mappers.getMapper(ProductMapper.class);

    @Mapping(target = "baseUnitId", source = "baseUnit.id")
    @Mapping(target = "subCategoryId", source = "subcategory.id")
    @Mapping(target = "priority", source = "priority")
    @Mapping(target = "brandId", source = "brand.id")
    @Mapping(target = "description", expression = "java(ProductDescription.text(product.getDescription(), product.getDescriptionFormatted()))")
    @Mapping(target = "descriptionHtml", expression = "java(ProductDescription.html(product.getDescription(), product.getDescriptionFormatted()))")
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


    @Mapping(target = "subCategoryId", source = "subcategory.id")
    @Mapping(target = "stockType", source = "productStockType")
    @Mapping(target = "stock", expression = "java(stockQuantity(product.getStock()))")
    @Mapping(target = "productVariantDetails", source = "variants")
    @Mapping(target = "description", expression = "java(ProductDescription.text(product.getDescription(), product.getDescriptionFormatted()))")
    @Mapping(target = "descriptionHtml", expression = "java(ProductDescription.html(product.getDescription(), product.getDescriptionFormatted()))")
    ProductDetailsResponse productToProductDetailResponse(Product product);

    default ProductVariantDetailsResponse productVariantToProductVariantDetailsResponse(ProductVariant variant) {
        if (variant == null) {
            return null;
        }

        ProductPrice price = variant.activePriceOn(LocalDate.now()).orElse(null);
        return new ProductVariantDetailsResponse(
                variant.getId(),
                variant.getName(),
                stockQuantity(variant.getStock()),
                price != null ? price.getBasePrice() : null,
                price != null ? price.getSalePrice() : null,
                variant.getBaseUnitAmount()
        );
    }

    default BigDecimal stockQuantity(ProductStock stock) {
        return stock != null ? stock.getQuantity() : BigDecimal.ZERO;
    }

}
