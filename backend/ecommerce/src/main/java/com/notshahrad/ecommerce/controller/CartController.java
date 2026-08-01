package com.notshahrad.ecommerce.controller;

import com.notshahrad.ecommerce.dto.cart.AddCartItemRequest;
import com.notshahrad.ecommerce.dto.cart.CartMapper;
import com.notshahrad.ecommerce.dto.cart.CartResponse;
import com.notshahrad.ecommerce.entity.Cart;
import com.notshahrad.ecommerce.entity.CartItem;
import com.notshahrad.ecommerce.entity.ProductVariant;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.enums.ProductStockType;
import com.notshahrad.ecommerce.service.CartItemService;
import com.notshahrad.ecommerce.service.CartService;
import com.notshahrad.ecommerce.service.ProductVariantService;
import com.notshahrad.ecommerce.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.security.Principal;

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
    public ResponseEntity<CartResponse> addToCart(@RequestBody AddCartItemRequest addCartItemRequest,
                                                  Principal principal) {
        User user = getAuthenticatedUser(principal);
        ProductVariant variant = productVariantService.findById(addCartItemRequest.productVariantId())
                .orElseThrow(() -> new IllegalArgumentException("ProductVariant not found: " + addCartItemRequest.productVariantId()));

        if (addCartItemRequest.quantity() == null || addCartItemRequest.quantity() <= 0) {
            throw new IllegalArgumentException("Quantity must be at least 1");
        }
        if (addCartItemRequest.price() == null || addCartItemRequest.price().compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Price must be zero or greater");
        }

        Cart cart = cartService.getOrCreateByUser(user);

        CartItem cartItem = cartItemService.findByCartAndProductVariant(cart, variant)
                .orElse(new CartItem());

        long requestedQuantity = addCartItemRequest.quantity();
        long nextQuantity = cartItem.getId() == null
                ? requestedQuantity
                : cartItem.getQuantity() + requestedQuantity;
        validateAvailableQuantity(variant, nextQuantity);

        if (cartItem.getId() == null) {
            cartItem.setCart(cart);
            cartItem.setProductVariant(variant);
            cartItem.setQuantity(requestedQuantity);
            cart.getCartItems().add(cartItem);
        } else {
            cartItem.setQuantity(nextQuantity);
        }
        cartItem.setPricePerUnit(addCartItemRequest.price().doubleValue());

        cartItemService.save(cartItem);
        cartService.save(cart);

        return ResponseEntity.ok(cartMapper.toCartResponse(cart));
    }

    @GetMapping("/me")
    public ResponseEntity<CartResponse> getMyCart(Principal principal) {
        User user = getAuthenticatedUser(principal);
        Cart cart = cartService.findByUser(user).orElse(cartService.getOrCreateByUser(user));
        return ResponseEntity.ok(cartMapper.toCartResponse(cart));
    }

    @GetMapping("/{username}")
    public ResponseEntity<CartResponse> getCart(@PathVariable String username,
                                                Principal principal) {
        User user = getUserOwnedByPrincipal(username, principal);
        Cart cart = cartService.findByUser(user).orElse(cartService.getOrCreateByUser(user));
        return ResponseEntity.ok(cartMapper.toCartResponse(cart));
    }

    @PutMapping("/item/{cartItemId}")
    public ResponseEntity<CartResponse> updateCartItem(@PathVariable Long cartItemId,
                                                       @RequestParam Long quantity,
                                                       Principal principal) {
        if (quantity == null || quantity < 1) {
            throw new IllegalArgumentException("Quantity must be at least 1");
        }

        CartItem cartItem = cartItemService.findById(cartItemId)
                .orElseThrow(() -> new IllegalArgumentException("Cart item not found: " + cartItemId));
        requireCartOwnership(cartItem.getCart(), principal);
        validateAvailableQuantity(cartItem.getProductVariant(), quantity);

        cartItem.setQuantity(quantity);
        cartItemService.save(cartItem);

        return ResponseEntity.ok(cartMapper.toCartResponse(cartItem.getCart()));
    }

    @DeleteMapping("/item/{cartItemId}")
    public ResponseEntity<CartResponse> removeCartItem(@PathVariable Long cartItemId,
                                                       Principal principal) {
        CartItem cartItem = cartItemService.findById(cartItemId)
                .orElseThrow(() -> new IllegalArgumentException("Cart item not found: " + cartItemId));

        Cart cart = cartItem.getCart();
        requireCartOwnership(cart, principal);
        cart.getCartItems().remove(cartItem);
        cartItemService.deleteById(cartItemId);
        cartService.save(cart);

        return ResponseEntity.ok(cartMapper.toCartResponse(cart));
    }

    @DeleteMapping("/me/clear")
    public ResponseEntity<CartResponse> clearMyCart(Principal principal) {
        User user = getAuthenticatedUser(principal);
        Cart cart = cartService.findByUser(user)
                .orElseThrow(() -> new IllegalArgumentException("Cart not found for user: " + user.getUsername()));
        clearCartItems(cart);
        return ResponseEntity.ok(cartMapper.toCartResponse(cart));
    }

    @DeleteMapping("/{username}/clear")
    public ResponseEntity<CartResponse> clearCart(@PathVariable String username,
                                                  Principal principal) {
        User user = getUserOwnedByPrincipal(username, principal);
        Cart cart = cartService.findByUser(user).orElseThrow(() -> new IllegalArgumentException("Cart not found for user: " + username));
        clearCartItems(cart);

        return ResponseEntity.ok(cartMapper.toCartResponse(cart));
    }

    private User getAuthenticatedUser(Principal principal) {
        if (principal == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication is required");
        }

        return userService.findByUsername(principal.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authenticated user not found"));
    }

    private User getUserOwnedByPrincipal(String username, Principal principal) {
        User user = getAuthenticatedUser(principal);
        if (!user.getUsername().equals(username)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only access your own cart");
        }

        return user;
    }

    private void requireCartOwnership(Cart cart, Principal principal) {
        User user = getAuthenticatedUser(principal);
        if (cart == null || cart.getUser() == null || !cart.getUser().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only modify your own cart");
        }
    }

    private void validateAvailableQuantity(ProductVariant variant, Long requestedQuantity) {
        if (requestedQuantity == null || requestedQuantity < 1) {
            throw new IllegalArgumentException("Quantity must be at least 1");
        }

        BigDecimal availableQuantity = getAvailableCartQuantity(variant);
        if (availableQuantity.compareTo(BigDecimal.valueOf(requestedQuantity)) < 0) {
            throw new IllegalArgumentException("Requested quantity is greater than available stock");
        }
    }

    private BigDecimal getAvailableCartQuantity(ProductVariant variant) {
        if (variant.getProduct().getProductStockType() == ProductStockType.SHARED) {
            if (variant.getProduct().getStock() == null || variant.getProduct().getStock().getQuantity() == null) {
                return BigDecimal.ZERO;
            }
            if (variant.getBaseUnitAmount() == null || variant.getBaseUnitAmount().compareTo(BigDecimal.ZERO) <= 0) {
                return BigDecimal.ZERO;
            }
            return variant.getProduct().getStock().getQuantity().divideToIntegralValue(variant.getBaseUnitAmount());
        }

        if (variant.getStock() == null || variant.getStock().getQuantity() == null) {
            return BigDecimal.ZERO;
        }

        return variant.getStock().getQuantity();
    }

    private void clearCartItems(Cart cart) {
        cart.getCartItems().clear();
        cartItemService.findAll() // remove only cart entries not all. We'll iterate to avoid stale detach issues.
                .stream()
                .filter(ci -> ci.getCart().getId().equals(cart.getId()))
                .forEach(ci -> cartItemService.deleteById(ci.getId()));

        cartService.save(cart);
    }
}
