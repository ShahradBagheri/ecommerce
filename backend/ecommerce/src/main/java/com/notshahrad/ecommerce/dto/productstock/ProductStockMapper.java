package com.notshahrad.ecommerce.dto.productstock;

import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.entity.ProductStock;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Named;

@Mapper(componentModel = "spring")
public interface ProductStockMapper {

    @Mapping(target = "productId", source = "product.id")
    @Mapping(target = "productVariantId", source = "productVariant.id")
    @Mapping(target = "productName", source = "productStock", qualifiedByName = "stockProductName")
    @Mapping(target = "baseUnitName", source = "productStock", qualifiedByName = "stockBaseUnitName")
    @Mapping(target = "productVariantName", source = "productVariant.name")
    ProductStockResponse productStockToProductStockResponse(ProductStock productStock);

    @Named("stockProductName")
    default String stockProductName(ProductStock stock) {
        Product product = stockProduct(stock);
        return product == null ? null : product.getName();
    }

    @Named("stockBaseUnitName")
    default String stockBaseUnitName(ProductStock stock) {
        Product product = stockProduct(stock);
        return product == null || product.getBaseUnit() == null ? null : product.getBaseUnit().getName();
    }

    private Product stockProduct(ProductStock stock) {
        if (stock.getProduct() != null) {
            return stock.getProduct();
        }
        var variant = stock.getProductVariant();
        return variant == null ? null : variant.getProduct();
    }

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
