package com.notshahrad.ecommerce.controller;

import com.notshahrad.ecommerce.dto.cart.AddCartItemRequest;
import com.notshahrad.ecommerce.dto.cart.CartMapper;
import com.notshahrad.ecommerce.dto.cart.CartResponse;
import com.notshahrad.ecommerce.entity.Cart;
import com.notshahrad.ecommerce.entity.CartItem;
import com.notshahrad.ecommerce.entity.ProductVariant;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.service.CartItemService;
import com.notshahrad.ecommerce.service.CartService;
import com.notshahrad.ecommerce.service.ProductVariantService;
import com.notshahrad.ecommerce.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/cart")
public class CartController {

    private final CartService cartService;
    private final CartItemService cartItemService;
    private final UserService userService;
    private final ProductVariantService productVariantService;
    private final CartMapper cartMapper;

    public CartController(CartService cartService,
                          CartItemService cartItemService,
                          UserService userService,
                          ProductVariantService productVariantService,
                          CartMapper cartMapper) {
        this.cartService = cartService;
        this.cartItemService = cartItemService;
        this.userService = userService;
        this.productVariantService = productVariantService;
        this.cartMapper = cartMapper;
    }

    @PostMapping("/add")
    public ResponseEntity<CartResponse> addToCart(@RequestBody AddCartItemRequest addCartItemRequest) {
        User user = userService.findByUsername(addCartItemRequest.username())
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + addCartItemRequest.username()));

        ProductVariant variant = productVariantService.findById(addCartItemRequest.productVariantId())
                .orElseThrow(() -> new IllegalArgumentException("ProductVariant not found: " + addCartItemRequest.productVariantId()));

        if (addCartItemRequest.quantity() == null || addCartItemRequest.quantity() <= 0) {
            throw new IllegalArgumentException("Quantity must be at least 1");
        }

        Cart cart = cartService.getOrCreateByUser(user);

        CartItem cartItem = cartItemService.findByCartAndProductVariant(cart, variant)
                .orElse(new CartItem());

        if (cartItem.getId() == null) {
            cartItem.setCart(cart);
            cartItem.setProductVariant(variant);
            cartItem.setQuantity(addCartItemRequest.quantity());
            cart.getCartItems().add(cartItem);
        } else {
            cartItem.setQuantity(cartItem.getQuantity() + addCartItemRequest.quantity());
        }

        cartItemService.save(cartItem);
        cartService.save(cart);

        return ResponseEntity.ok(cartMapper.toCartResponse(cart));
    }

    @GetMapping("/{username}")
    public ResponseEntity<CartResponse> getCart(@PathVariable String username) {
        User user = userService.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));

        Cart cart = cartService.findByUser(user).orElse(cartService.getOrCreateByUser(user));
        return ResponseEntity.ok(cartMapper.toCartResponse(cart));
    }

    @PutMapping("/item/{cartItemId}")
    public ResponseEntity<CartResponse> updateCartItem(@PathVariable Long cartItemId,
                                                       @RequestParam Long quantity) {
        if (quantity == null || quantity < 1) {
            throw new IllegalArgumentException("Quantity must be at least 1");
        }

        CartItem cartItem = cartItemService.findById(cartItemId)
                .orElseThrow(() -> new IllegalArgumentException("Cart item not found: " + cartItemId));

        cartItem.setQuantity(quantity);
        cartItemService.save(cartItem);

        return ResponseEntity.ok(cartMapper.toCartResponse(cartItem.getCart()));
    }

    @DeleteMapping("/item/{cartItemId}")
    public ResponseEntity<CartResponse> removeCartItem(@PathVariable Long cartItemId) {
        CartItem cartItem = cartItemService.findById(cartItemId)
                .orElseThrow(() -> new IllegalArgumentException("Cart item not found: " + cartItemId));

        Cart cart = cartItem.getCart();
        cart.getCartItems().remove(cartItem);
        cartItemService.deleteById(cartItemId);
        cartService.save(cart);

        return ResponseEntity.ok(cartMapper.toCartResponse(cart));
    }

    @DeleteMapping("/{username}/clear")
    public ResponseEntity<CartResponse> clearCart(@PathVariable String username) {
        User user = userService.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("User not found: " + username));

        Cart cart = cartService.findByUser(user).orElseThrow(() -> new IllegalArgumentException("Cart not found for user: " + username));
        cart.getCartItems().clear();
        cartItemService.findAll() // remove only cart entries not all. We'll iterate to avoid stale detach issues.
                .stream()
                .filter(ci -> ci.getCart().getId().equals(cart.getId()))
                .forEach(ci -> cartItemService.deleteById(ci.getId()));

        cartService.save(cart);

        return ResponseEntity.ok(cartMapper.toCartResponse(cart));
    }
}
