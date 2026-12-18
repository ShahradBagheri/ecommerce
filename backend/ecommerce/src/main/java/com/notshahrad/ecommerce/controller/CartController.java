package com.notshahrad.ecommerce.controller;

import com.notshahrad.ecommerce.dto.cart.AddCartItemRequest;
import com.notshahrad.ecommerce.dto.cart.CartMapper;
import com.notshahrad.ecommerce.dto.cart.CartResponse;
import com.notshahrad.ecommerce.dto.cart.CartItemResponse;
import com.notshahrad.ecommerce.dto.sale.SaleTotals;
import com.notshahrad.ecommerce.service.impl.SaleSettingsService;
import com.notshahrad.ecommerce.service.impl.DeliveryScheduleService;
import com.notshahrad.ecommerce.entity.Cart;
import com.notshahrad.ecommerce.entity.CartItem;
import com.notshahrad.ecommerce.entity.ProductVariant;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.entity.Order;
import com.notshahrad.ecommerce.entity.OrderItem;
import com.notshahrad.ecommerce.enums.OrderStatus;
import com.notshahrad.ecommerce.repository.OrderRepository;
import com.notshahrad.ecommerce.repository.ProductStockRepository;
import com.notshahrad.ecommerce.dto.order.OrderMapper;
import com.notshahrad.ecommerce.dto.order.OrderResponse;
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
import com.notshahrad.ecommerce.enums.PaymentStatus;
import java.time.Instant;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@RestController
@RequestMapping("/cart")
public class CartController {

    private final CartService cartService;
    private final CartItemService cartItemService;
    private final UserService userService;
    private final ProductVariantService productVariantService;
    private final CartMapper cartMapper;
    private final OrderRepository orders;
    private final ProductStockRepository stocks;
    private final SaleSettingsService saleSettings;
    private final DeliveryScheduleService deliverySchedule;

    public CartController(CartService cartService,
                          CartItemService cartItemService,
                          UserService userService,
                          ProductVariantService productVariantService,
                          CartMapper cartMapper, OrderRepository orders, ProductStockRepository stocks, SaleSettingsService saleSettings, DeliveryScheduleService deliverySchedule) {
        this.cartService = cartService;
        this.cartItemService = cartItemService;
        this.userService = userService;
        this.productVariantService = productVariantService;
        this.cartMapper = cartMapper;
        this.orders = orders;
        this.stocks = stocks;
        this.saleSettings = saleSettings;
        this.deliverySchedule = deliverySchedule;
    }

    public record CheckoutRequest(String name, String email, String address, String city, String zip, Boolean privacyPolicyAccepted, BigDecimal deliveryLatitude, BigDecimal deliveryLongitude,
                                  LocalDate deliveryDate, LocalTime deliveryStart, LocalTime deliveryEnd, BigDecimal simulatedPaymentTotal) {}

    public record CheckoutQuote(CartResponse cart, SaleTotals totals) {}

    @GetMapping("/me/checkout-quote")
    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public CheckoutQuote checkoutQuote(Principal principal) {
        User user = getAuthenticatedUser(principal);
        var lines = cartService.findByUser(user).stream().flatMap(cart -> cart.getCartItems().stream())
                .map(item -> {
                    CartItemResponse line = cartMapper.toCartItemResponse(item);
                    return new CartItemResponse(line.id(), line.productVariantId(), line.productName(),
                            line.variantAmount(), line.unitName(), line.quantity(), activeUnitPrice(item.getProductVariant()));
                }).toList();
        BigDecimal subtotal = lines.stream().map(line -> line.pricePerUnit().multiply(BigDecimal.valueOf(line.quantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new CheckoutQuote(new CartResponse(user.getId(), user.getUsername(), lines),
                saleSettings.calculate(subtotal, !lines.isEmpty()));
    }

    @PostMapping("/me/checkout")
    @Transactional(isolation = Isolation.SERIALIZABLE)
    public ResponseEntity<OrderResponse> checkout(@RequestBody CheckoutRequest request, Principal principal) {
        requirePrivacyAcceptance(request.privacyPolicyAccepted());
        User user = getAuthenticatedUser(principal);
        Cart cart = cartService.findByUser(user)
                .filter(current -> !current.getCartItems().isEmpty())
                .orElseThrow(() -> new IllegalArgumentException("Cart is empty"));
        if (request.name() == null || request.name().isBlank() || request.address() == null || request.address().isBlank()
                || request.city() == null || request.city().isBlank() || request.zip() == null || request.zip().isBlank()) {
            throw new IllegalArgumentException("Delivery name and address are required");
        }

        Order order = new Order();
        order.setUser(user);
        order.setStatus(OrderStatus.PENDING);
        order.setDeliveryName(request.name().trim());
        order.setDeliveryEmail(request.email());
        order.setDeliveryAddress(request.address().trim());
        order.setDeliveryCity(request.city().trim());
        order.setDeliveryPostalCode(request.zip().trim());
        deliverySchedule.applySelection(order, request.deliveryLatitude(), request.deliveryLongitude(),
                request.deliveryDate(), request.deliveryStart(), request.deliveryEnd());

        java.util.Map<Long, BigDecimal> quantities = new java.util.TreeMap<>();
        for (CartItem cartItem : cart.getCartItems()) {
            ProductVariant variant = cartItem.getProductVariant();
            validateAvailableQuantity(cart, cartItem, variant, cartItem.getQuantity());
            boolean shared = variant.getProduct().getProductStockType() == ProductStockType.SHARED;
            var stock = shared ? variant.getProduct().getStock() : variant.getStock();
            BigDecimal amount = shared ? baseUnits(variant, cartItem.getQuantity()) : BigDecimal.valueOf(cartItem.getQuantity());
            quantities.merge(stock.getId(), amount, BigDecimal::add);
            BigDecimal price = activeUnitPrice(variant);
            OrderItem item = new OrderItem();
            item.setOrder(order);
            item.setProductVariant(variant);
            item.setQuantity(cartItem.getQuantity());
            item.setUnitPrice(price);
            item.setTotalPrice(price.multiply(BigDecimal.valueOf(cartItem.getQuantity())));
            order.getItems().add(item);
        }
        SaleTotals totals = saleSettings.calculate(SaleTotals.subtotal(order), true);
        if (request.simulatedPaymentTotal() != null && totals.totalPrice().compareTo(request.simulatedPaymentTotal()) != 0) {
            throw new IllegalArgumentException("Checkout total changed. Review the updated total.");
        }
        totals.applyTo(order);
        quantities.forEach((id, amount) -> {
            if (stocks.reserveForCheckout(id, amount) != 1) {
                throw new IllegalArgumentException("Requested quantity is greater than available stock");
            }
        });
        order.setSimulatedPaymentTotal(totals.totalPrice());
        order.setPaymentStatus(PaymentStatus.AWAITING_PAYMENT);
        order.setPaymentExpiresAt(Instant.now().plus(Duration.ofMinutes(15)));
        order.getStockHolds().putAll(quantities);
        Order saved = orders.saveAndFlush(order);
        cart.getCartItems().clear();
        cartService.save(cart);
        return ResponseEntity.ok(OrderMapper.INSTANCE.toOrderResponse(saved));
    }

    @PostMapping("/add")
    @Transactional(isolation = Isolation.SERIALIZABLE)
    public ResponseEntity<CartResponse> addToCart(@RequestBody AddCartItemRequest addCartItemRequest,
                                                  Principal principal) {
        User user = getAuthenticatedUser(principal);
        ProductVariant variant = productVariantService.findById(addCartItemRequest.productVariantId())
                .orElseThrow(() -> new IllegalArgumentException("ProductVariant not found: " + addCartItemRequest.productVariantId()));

        if (addCartItemRequest.quantity() == null || addCartItemRequest.quantity() <= 0) {
            throw new IllegalArgumentException("Quantity must be at least 1");
        }

        Cart cart = cartService.getOrCreateByUser(user);

        CartItem cartItem = cartItemService.findByCartAndProductVariant(cart, variant)
                .orElse(new CartItem());

        long requestedQuantity = addCartItemRequest.quantity();
        long nextQuantity = cartItem.getId() == null
                ? requestedQuantity
                : cartItem.getQuantity() + requestedQuantity;
        validateAvailableQuantity(cart, cartItem, variant, nextQuantity);
        cartItem.setPricePerUnit(activeUnitPrice(variant));

        if (cartItem.getId() == null) {
            cartItem.setCart(cart);
            cartItem.setProductVariant(variant);
            cartItem.setQuantity(requestedQuantity);
            cart.getCartItems().add(cartItem);
        } else {
            cartItem.setQuantity(nextQuantity);
        }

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

    @PostMapping("/me/check-stock")
    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public ResponseEntity<CartResponse> checkCheckoutStock(@RequestBody(required = false) PrivacyAcceptance request, Principal principal) {
        requirePrivacyAcceptance(request == null ? null : request.privacyPolicyAccepted());
        Cart cart = cartService.findByUser(getAuthenticatedUser(principal))
                .filter(current -> !current.getCartItems().isEmpty())
                .orElseThrow(() -> new IllegalArgumentException("Cart is empty"));
        for (CartItem item : cart.getCartItems()) {
            validateAvailableQuantity(cart, item, item.getProductVariant(), item.getQuantity());
        }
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
    @Transactional(isolation = Isolation.SERIALIZABLE)
    public ResponseEntity<CartResponse> updateCartItem(@PathVariable Long cartItemId,
                                                       @RequestParam Long quantity,
                                                       Principal principal) {
        if (quantity == null || quantity < 1) {
            throw new IllegalArgumentException("Quantity must be at least 1");
        }

        CartItem cartItem = cartItemService.findById(cartItemId)
                .orElseThrow(() -> new IllegalArgumentException("Cart item not found: " + cartItemId));
        requireCartOwnership(cartItem.getCart(), principal);
        validateAvailableQuantity(cartItem.getCart(), cartItem, cartItem.getProductVariant(), quantity);
        cartItem.setPricePerUnit(activeUnitPrice(cartItem.getProductVariant()));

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

    public record PrivacyAcceptance(Boolean privacyPolicyAccepted) {}

    private void requirePrivacyAcceptance(Boolean accepted) {
        if (!Boolean.TRUE.equals(accepted)) {
            throw new IllegalArgumentException("Privacy policy acceptance is required");
        }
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

    private BigDecimal activeUnitPrice(ProductVariant variant) {
        var price = variant.activePriceOn(LocalDate.now())
                .orElseThrow(() -> new IllegalArgumentException("Variant has no active price"));
        BigDecimal unitPrice = price.getSalePrice() == null ? price.getBasePrice() : price.getSalePrice();
        if (unitPrice == null || unitPrice.signum() < 0) {
            throw new IllegalArgumentException("Variant price must be zero or greater");
        }
        return SaleTotals.money(unitPrice);
    }

    private void validateAvailableQuantity(Cart cart, CartItem editedItem, ProductVariant variant, long requestedQuantity) {
        if (requestedQuantity < 1) {
            throw new IllegalArgumentException("Quantity must be at least 1");
        }

        var stock = variant.getStock();
        BigDecimal required = BigDecimal.valueOf(requestedQuantity);
        if (variant.getProduct().getProductStockType() == ProductStockType.SHARED) {
            stock = variant.getProduct().getStock();
            required = baseUnits(variant, requestedQuantity);
            for (CartItem other : cart.getCartItems()) {
                if (other.getId().equals(editedItem.getId())) continue;
                ProductVariant otherVariant = other.getProductVariant();
                if (otherVariant.getProduct().getId().equals(variant.getProduct().getId())) {
                    required = required.add(baseUnits(otherVariant, other.getQuantity()));
                }
            }
        }
        if (stock == null || stock.getQuantity() == null || required.compareTo(stock.getQuantity()) > 0) {
            throw new IllegalArgumentException("Requested quantity is greater than available stock");
        }
    }

    private BigDecimal baseUnits(ProductVariant variant, long quantity) {
        if (variant.getBaseUnitAmount() == null || variant.getBaseUnitAmount().signum() <= 0) {
            throw new IllegalArgumentException("Variant needs a positive base unit amount");
        }
        return variant.getBaseUnitAmount().multiply(BigDecimal.valueOf(quantity));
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
