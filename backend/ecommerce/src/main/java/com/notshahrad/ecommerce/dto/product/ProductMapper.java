package com.notshahrad.ecommerce.dto.product;

import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.entity.ProductPrice;
import com.notshahrad.ecommerce.entity.ProductStock;
import com.notshahrad.ecommerce.entity.ProductVariant;
import com.notshahrad.ecommerce.dto.productvariant.ProductVariantDetailsResponse;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.factory.Mappers;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;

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


    @Mapping(target = "subCategoryId", source = "subcategory.id")
    @Mapping(target = "stockType", source = "productStockType")
    @Mapping(target = "stock", expression = "java(stockQuantity(product.getStock()))")
    @Mapping(target = "productVariantDetails", source = "variants")
    ProductDetailsResponse productToProductDetailResponse(Product product);

    default ProductVariantDetailsResponse productVariantToProductVariantDetailsResponse(ProductVariant variant) {
        if (variant == null) {
            return null;
        }

        ProductPrice price = currentPrice(variant.getPrices());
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

    default ProductPrice currentPrice(List<ProductPrice> prices) {
        if (prices == null || prices.isEmpty()) {
            return null;
        }

        LocalDate today = LocalDate.now();
        return prices.stream()
                .filter(price -> !price.getStartDate().isAfter(today))
                .filter(price -> price.getEndDate() == null || !price.getEndDate().isBefore(today))
                .max(Comparator.comparing(ProductPrice::getStartDate))
                .orElseGet(() -> prices.stream()
                        .max(Comparator.comparing(ProductPrice::getStartDate))
                        .orElse(null));
    }
}
