package com.notshahrad.ecommerce.dto.cart;

import com.notshahrad.ecommerce.entity.Cart;
import com.notshahrad.ecommerce.entity.CartItem;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.factory.Mappers;

import java.math.BigDecimal;

@Mapper(componentModel = "spring", imports = {BigDecimal.class})
public interface CartMapper {

    CartMapper INSTANCE = Mappers.getMapper(CartMapper.class);

    @Mapping(target = "userId", source = "user.id")
    @Mapping(target = "username", source = "user.username")
    @Mapping(target = "items", source = "cartItems")
    CartResponse toCartResponse(Cart cart);

    @Mapping(target = "id", source = "id")
    @Mapping(target = "productVariantId", source = "productVariant.id")
    @Mapping(target = "productName", source = "productVariant.product.name")
    @Mapping(target = "variantAmount", source = "productVariant.amount")
    @Mapping(target = "unitName", source = "productVariant.unit.name")
    @Mapping(target = "quantity", source = "quantity")
    @Mapping(target = "pricePerUnit", source = "pricePerUnit")
    CartItemResponse toCartItemResponse(CartItem item);
}
