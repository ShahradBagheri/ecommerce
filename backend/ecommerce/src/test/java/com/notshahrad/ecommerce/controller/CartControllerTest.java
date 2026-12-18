package com.notshahrad.ecommerce.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.notshahrad.ecommerce.dto.cart.AddCartItemRequest;
import com.notshahrad.ecommerce.dto.cart.CartMapper;
import com.notshahrad.ecommerce.entity.*;
import com.notshahrad.ecommerce.enums.ProductStockType;
import com.notshahrad.ecommerce.service.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.security.Principal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class CartControllerTest {
    final CartService carts = mock(CartService.class);
    final CartItemService items = mock(CartItemService.class);
    final UserService users = mock(UserService.class);
    final ProductVariantService variants = mock(ProductVariantService.class);
    final com.notshahrad.ecommerce.repository.OrderRepository orders = mock(com.notshahrad.ecommerce.repository.OrderRepository.class);
    final com.notshahrad.ecommerce.repository.ProductStockRepository stocks = mock(com.notshahrad.ecommerce.repository.ProductStockRepository.class);
    final com.notshahrad.ecommerce.repository.SaleSettingsRepository settingsRepository = mock(com.notshahrad.ecommerce.repository.SaleSettingsRepository.class);
    final com.notshahrad.ecommerce.service.impl.SaleSettingsService saleSettings = new com.notshahrad.ecommerce.service.impl.SaleSettingsService(settingsRepository);
    final com.notshahrad.ecommerce.service.impl.DeliveryScheduleService deliverySchedule = mock(com.notshahrad.ecommerce.service.impl.DeliveryScheduleService.class);
    final CartController controller = new CartController(carts, items, users, variants, CartMapper.INSTANCE,
            orders, stocks, saleSettings, deliverySchedule);
    final Principal principal = () -> "customer";
    final Cart cart = new Cart();
    final Product product = new Product();
    final ProductVariant variant = new ProductVariant();
    final ProductPrice price = new ProductPrice();

    @BeforeEach
    void setup() {
        User user = new User();
        user.setId(1L);
        cart.setUser(user);
        when(users.findByUsername("customer")).thenReturn(Optional.of(user));
        when(carts.getOrCreateByUser(user)).thenReturn(cart);
        product.setId(2L);
        product.setProductStockType(ProductStockType.SHARED);
        ProductStock stock = new ProductStock();
        stock.setQuantity(BigDecimal.TEN);
        product.setStock(stock);
        variant.setId(3L);
        variant.setProduct(product);
        variant.setBaseUnitAmount(BigDecimal.valueOf(5));
        price.setStartDate(LocalDate.now());
        price.setEndDate(LocalDate.now());
        price.setBasePrice(new BigDecimal("19.99"));
        variant.setPrices(List.of(price));
        when(variants.findById(3L)).thenReturn(Optional.of(variant));
    }

    @Test
    void legacyRequestUsesActiveSalePrice() throws Exception {
        price.setSalePrice(new BigDecimal("12.34"));
        var request = new ObjectMapper().readValue(
                "{\"productVariantId\":3,\"quantity\":2,\"price\":0.01}", AddCartItemRequest.class);
        var response = controller.addToCart(request, principal).getBody();
        assertThat(response.items().get(0).pricePerUnit()).isEqualByComparingTo("12.34");
    }

    @Test
    void checkoutRechecksInventoryAfterAnAdminAdjustment() {
        when(carts.findByUser(cart.getUser())).thenReturn(Optional.of(cart));
        line(7L, variant);
        assertThat(controller.checkCheckoutStock(new CartController.PrivacyAcceptance(true), principal).getStatusCode().is2xxSuccessful()).isTrue();
        product.getStock().setQuantity(BigDecimal.ONE.negate());
        assertThatThrownBy(() -> controller.checkCheckoutStock(new CartController.PrivacyAcceptance(true), principal)).hasMessageContaining("available stock");
        product.setProductStockType(ProductStockType.VARIANT);
        variant.setStock(product.getStock());
        assertThatThrownBy(() -> controller.checkCheckoutStock(new CartController.PrivacyAcceptance(true), principal)).hasMessageContaining("available stock");
    }

    @Test
    void checkoutRejectsMissingOrUncheckedPrivacyAcceptance() throws Exception {
        var mapper = new ObjectMapper();
        for (String json : List.of("{}", "{\"privacyPolicyAccepted\":false}", "{\"privacyPolicyAccepted\":null}")) {
            var request = mapper.readValue(json, CartController.CheckoutRequest.class);
            assertThatThrownBy(() -> controller.checkout(request, principal)).hasMessageContaining("Privacy policy acceptance");
            var acceptance = mapper.readValue(json, CartController.PrivacyAcceptance.class);
            assertThatThrownBy(() -> controller.checkCheckoutStock(acceptance, principal)).hasMessageContaining("Privacy policy acceptance");
        }
        assertThatThrownBy(() -> controller.checkCheckoutStock(null, principal)).hasMessageContaining("Privacy policy acceptance");
        verifyNoInteractions(orders, stocks);
    }

    @Test
    void checkoutReservesStockCreatesOrderAndClearsCart() {
        when(carts.findByUser(cart.getUser())).thenReturn(Optional.of(cart));
        product.getStock().setId(9L);
        line(7L, variant);
        when(stocks.reserveForCheckout(9L, BigDecimal.valueOf(5))).thenReturn(1);
        when(orders.saveAndFlush(any())).thenAnswer(invocation -> invocation.getArgument(0));
        SaleSettings settings = new SaleSettings();
        settings.setShippingEnabled(true);
        settings.setShippingAmount(new BigDecimal("5.00"));
        settings.setTaxEnabled(true);
        settings.setTaxPercentage(new BigDecimal("7.50"));
        when(settingsRepository.findById(1L)).thenReturn(Optional.of(settings));
        var quote = controller.checkoutQuote(principal);
        assertThat(quote.totals().totalPrice()).isEqualByComparingTo("26.49");
        assertThat(quote.cart().items().get(0).pricePerUnit()).isEqualByComparingTo("19.99");
        var response = controller.checkout(new CartController.CheckoutRequest("Customer", "", "Street", "City", "123", true, BigDecimal.ONE, BigDecimal.TEN, LocalDate.now().plusDays(1), java.time.LocalTime.of(9, 0), java.time.LocalTime.of(10, 0), quote.totals().totalPrice()), principal).getBody();
        assertThat(response.simulatedPaymentTotal()).isEqualByComparingTo("26.49");
        assertThat(response.paymentStatus()).isEqualTo(com.notshahrad.ecommerce.enums.PaymentStatus.AWAITING_PAYMENT);
        assertThat(response.paymentExpiresAt()).isBetween(java.time.Instant.now().plusSeconds(890), java.time.Instant.now().plusSeconds(901));
        assertThat(response.status()).isEqualTo(com.notshahrad.ecommerce.enums.OrderStatus.PENDING);
        assertThat(response.totalPrice()).isEqualByComparingTo("26.49");
        verify(deliverySchedule).applySelection(any(Order.class), eq(BigDecimal.ONE), eq(BigDecimal.TEN),
                eq(LocalDate.now().plusDays(1)), eq(java.time.LocalTime.of(9, 0)), eq(java.time.LocalTime.of(10, 0)));
        var saved = org.mockito.ArgumentCaptor.forClass(Order.class);
        verify(orders).saveAndFlush(saved.capture());
        assertThat(saved.getValue().getStockHolds()).containsEntry(9L, BigDecimal.valueOf(5));
        assertThat(saved.getValue().getItems()).hasSize(1);
        assertThat(saved.getValue().getItems().get(0).getTotalPrice()).isEqualByComparingTo("19.99");
        assertThat(saved.getValue().getShippingAmount()).isEqualByComparingTo("5.00");
        assertThat(saved.getValue().getTaxPercentage()).isEqualByComparingTo("7.50");
        assertThat(saved.getValue().getTaxAmount()).isEqualByComparingTo("1.50");
        settings.setTaxEnabled(false);
        assertThat(com.notshahrad.ecommerce.dto.order.OrderMapper.INSTANCE.toOrderResponse(saved.getValue()).totalPrice()).isEqualByComparingTo("26.49");
        assertThat(cart.getCartItems()).isEmpty();
    }

    @Test
    void changedSimulationTotalLeavesCartAndStockUntouched() {
        when(carts.findByUser(cart.getUser())).thenReturn(Optional.of(cart));
        product.getStock().setId(9L);
        line(7L, variant);
        var request = new CartController.CheckoutRequest("Customer", "", "Street", "City", "123", true,
                BigDecimal.ONE, BigDecimal.TEN, LocalDate.now().plusDays(1),
                java.time.LocalTime.of(9, 0), java.time.LocalTime.of(10, 0), BigDecimal.ONE);
        assertThatThrownBy(() -> controller.checkout(request, principal)).hasMessageContaining("total changed");
        verifyNoInteractions(orders, stocks);
        assertThat(cart.getCartItems()).hasSize(1);
    }

    @Test
    void checkoutKeepsCartWhenStockReservationFails() {
        when(carts.findByUser(cart.getUser())).thenReturn(Optional.of(cart));
        product.getStock().setId(9L);
        line(7L, variant);
        assertThatThrownBy(() -> controller.checkout(
                new CartController.CheckoutRequest("Customer", "", "Street", "City", "123", true, BigDecimal.ONE, BigDecimal.TEN, LocalDate.now().plusDays(1), java.time.LocalTime.of(9, 0), java.time.LocalTime.of(10, 0), null), principal))
                .hasMessageContaining("available stock");
        verify(orders, never()).saveAndFlush(any());
        assertThat(cart.getCartItems()).hasSize(1);
    }

    @Test
    void expiredPriceDoesNotCreateALine() {
        price.setStartDate(LocalDate.now().minusDays(2));
        price.setEndDate(LocalDate.now().minusDays(1));
        assertThatThrownBy(() -> controller.addToCart(new AddCartItemRequest(3L, 1L), principal))
                .hasMessageContaining("no active price");
        assertThat(cart.getCartItems()).isEmpty();
    }

    @Test
    void addAndUpdateShareOneBalanceAcrossPackSizes() {
        ProductVariant other = new ProductVariant();
        other.setProduct(product);
        other.setBaseUnitAmount(BigDecimal.valueOf(6));
        line(7L, other);
        var request = new AddCartItemRequest(3L, 1L);
        assertThatThrownBy(() -> controller.addToCart(request, principal)).hasMessageContaining("available stock");

        CartItem edited = line(8L, variant);
        when(items.findById(8L)).thenReturn(Optional.of(edited));
        assertThatThrownBy(() -> controller.updateCartItem(8L, 1L, principal)).hasMessageContaining("available stock");
        other.setBaseUnitAmount(BigDecimal.valueOf(5));
        controller.updateCartItem(8L, 1L, principal);
        assertThat(edited.getPricePerUnit()).isEqualByComparingTo("19.99");
    }

    private CartItem line(long id, ProductVariant pack) {
        CartItem item = new CartItem();
        item.setId(id);
        item.setProductVariant(pack);
        item.setQuantity(1L);
        item.setCart(cart);
        cart.getCartItems().add(item);
        return item;
    }
}
