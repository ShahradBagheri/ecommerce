package com.notshahrad.ecommerce.dto.cart;

import com.notshahrad.ecommerce.entity.Cart;
import com.notshahrad.ecommerce.entity.CartItem;
import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.entity.ProductVariant;
import com.notshahrad.ecommerce.entity.Unit;
import com.notshahrad.ecommerce.entity.User;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import javax.annotation.processing.Generated;
import org.springframework.stereotype.Component;

@Generated(
    value = "org.mapstruct.ap.MappingProcessor",
    date = "2026-04-10T15:02:41+0330",
    comments = "version: 1.5.5.Final, compiler: javac, environment: Java 24.0.2 (Eclipse Adoptium)"
)
@Component
public class CartMapperImpl implements CartMapper {

    @Override
    public CartResponse toCartResponse(Cart cart) {
        if ( cart == null ) {
            return null;
        }

        Long userId = null;
        String username = null;
        List<CartItemResponse> items = null;

        userId = cartUserId( cart );
        username = cartUserUsername( cart );
        items = cartItemListToCartItemResponseList( cart.getCartItems() );

        CartResponse cartResponse = new CartResponse( userId, username, items );

        return cartResponse;
    }

    @Override
    public CartItemResponse toCartItemResponse(CartItem item) {
        if ( item == null ) {
            return null;
        }

        Long id = null;
        Long productVariantId = null;
        String productName = null;
        BigDecimal variantAmount = null;
        String unitName = null;
        Long quantity = null;

        id = item.getId();
        productVariantId = itemProductVariantId( item );
        productName = itemProductVariantProductName( item );
        variantAmount = itemProductVariantAmount( item );
        unitName = itemProductVariantUnitName( item );
        quantity = item.getQuantity();

        CartItemResponse cartItemResponse = new CartItemResponse( id, productVariantId, productName, variantAmount, unitName, quantity );

        return cartItemResponse;
    }

    private Long cartUserId(Cart cart) {
        if ( cart == null ) {
            return null;
        }
        User user = cart.getUser();
        if ( user == null ) {
            return null;
        }
        Long id = user.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String cartUserUsername(Cart cart) {
        if ( cart == null ) {
            return null;
        }
        User user = cart.getUser();
        if ( user == null ) {
            return null;
        }
        String username = user.getUsername();
        if ( username == null ) {
            return null;
        }
        return username;
    }

    protected List<CartItemResponse> cartItemListToCartItemResponseList(List<CartItem> list) {
        if ( list == null ) {
            return null;
        }

        List<CartItemResponse> list1 = new ArrayList<CartItemResponse>( list.size() );
        for ( CartItem cartItem : list ) {
            list1.add( toCartItemResponse( cartItem ) );
        }

        return list1;
    }

    private Long itemProductVariantId(CartItem cartItem) {
        if ( cartItem == null ) {
            return null;
        }
        ProductVariant productVariant = cartItem.getProductVariant();
        if ( productVariant == null ) {
            return null;
        }
        Long id = productVariant.getId();
        if ( id == null ) {
            return null;
        }
        return id;
    }

    private String itemProductVariantProductName(CartItem cartItem) {
        if ( cartItem == null ) {
            return null;
        }
        ProductVariant productVariant = cartItem.getProductVariant();
        if ( productVariant == null ) {
            return null;
        }
        Product product = productVariant.getProduct();
        if ( product == null ) {
            return null;
        }
        String name = product.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }

    private BigDecimal itemProductVariantAmount(CartItem cartItem) {
        if ( cartItem == null ) {
            return null;
        }
        ProductVariant productVariant = cartItem.getProductVariant();
        if ( productVariant == null ) {
            return null;
        }
        BigDecimal amount = productVariant.getAmount();
        if ( amount == null ) {
            return null;
        }
        return amount;
    }

    private String itemProductVariantUnitName(CartItem cartItem) {
        if ( cartItem == null ) {
            return null;
        }
        ProductVariant productVariant = cartItem.getProductVariant();
        if ( productVariant == null ) {
            return null;
        }
        Unit unit = productVariant.getUnit();
        if ( unit == null ) {
            return null;
        }
        String name = unit.getName();
        if ( name == null ) {
            return null;
        }
        return name;
    }
}
