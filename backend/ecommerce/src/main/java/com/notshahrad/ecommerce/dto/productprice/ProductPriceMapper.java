package com.notshahrad.ecommerce.dto.productprice;

import com.notshahrad.ecommerce.entity.ProductPrice;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.factory.Mappers;

@Mapper(componentModel = "spring")
public interface ProductPriceMapper {

    @Mapping(target = "variantId", source = "variant.id")
    @Mapping(target = "variantName", source = "variant.name")
    ProductPriceResponse productPriceToProductPriceResponse(ProductPrice productPrice);

    @Mapping(target = "variant.id", source = "variantId")
    @Mapping(target = "id", ignore = true)
    ProductPrice saveProductPriceRequestToProductPrice(SaveProductPriceRequest request);

    @Mapping(target = "variant.id", source = "variantId")
    ProductPrice updateProductPriceRequestToProductPrice(UpdateProductPriceRequest request);
}
