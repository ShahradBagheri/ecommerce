package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.enums.PaymentStatus;
import com.notshahrad.ecommerce.enums.OrderStatus;
import com.notshahrad.ecommerce.repository.OrderRepository;
import com.notshahrad.ecommerce.dto.invoice.InvoiceMapper;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.notshahrad.ecommerce.dto.delivery.DeliveryScheduleDto;
import com.notshahrad.ecommerce.dto.delivery.DeliveryScheduleDto.*;
import com.notshahrad.ecommerce.repository.DeliveryScheduleRepository;
import com.notshahrad.ecommerce.dto.order.OrderMapper;
import com.notshahrad.ecommerce.dto.sale.SaleSettingsDto;
import com.notshahrad.ecommerce.entity.*;
import com.notshahrad.ecommerce.exception.DateRangeOverlapException;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.*;
import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.*;

@DataJpaTest(showSql = false, properties = {
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
@Import({BetaPaymentService.class, ProductPriceServiceImpl.class, UserServiceImpl.class, SaleSettingsService.class, OrderServiceImpl.class})
class CommerceIntegrityTest {
    @Autowired EntityManager em;
    @Autowired ProductPriceServiceImpl prices;
    @Autowired UserServiceImpl users;
    @Autowired SaleSettingsService sales;
    @Autowired OrderServiceImpl orders;
    @Autowired DeliveryScheduleRepository scheduleRepository;

    @Autowired BetaPaymentService payments;
    @Autowired OrderRepository orderRepository;

    @Test
    void expiredHoldRestoresOriginalQuantityExactlyOnceAcrossReloads() {
        ProductStock stock = new ProductStock();
        stock.setQuantity(new BigDecimal("2.50"));
        em.persist(stock);
        Order order = new Order();
        order.setPaymentStatus(PaymentStatus.FAILED);
        order.setStatus(OrderStatus.PENDING);
        order.setPaymentExpiresAt(Instant.now().minusSeconds(10));
        order.getStockHolds().put(stock.getId(), new BigDecimal("3.75"));
        em.persist(order);
        em.flush();
        em.clear();

        new PaymentExpiryJob(orderRepository, payments).releaseExpiredOrders();
        em.flush();
        em.clear();
        payments.expire(order.getId());
        em.flush();
        em.clear();

        Order expired = em.find(Order.class, order.getId());
        assertThat(expired.getStatus()).isEqualTo(OrderStatus.CANCELLED);
        assertThat(expired.getPaymentStatus()).isEqualTo(PaymentStatus.EXPIRED);
        assertThat(expired.getStockHolds()).isEmpty();
        assertThat(orderRepository.duePayments(Instant.now())).isEmpty();
        assertThat(em.find(ProductStock.class, stock.getId()).getQuantity()).isEqualByComparingTo("6.25");
    }

    @Test
    void deliveryScheduleAndOrderSelectionSurviveDatabaseReload() {
        Clock clock = Clock.fixed(Instant.parse("2026-12-19T07:00:00Z"), ZoneId.of("Asia/Tehran"));
        var service = new DeliveryScheduleService(scheduleRepository, new ObjectMapper().findAndRegisterModules(), clock, 30);
        var slot = new Slot(LocalTime.of(12, 0), LocalTime.of(14, 0));
        var schedule = new DeliveryScheduleDto(Arrays.stream(DayOfWeek.values())
                .map(day -> new WeeklyDay(day, day == DayOfWeek.SATURDAY, day == DayOfWeek.SATURDAY ? List.of(slot) : List.of())).toList(), List.of());
        service.update(schedule);
        em.flush();
        em.clear();
        assertThat(service.settings().schedule()).isEqualTo(schedule);
        var order = new Order();
        LocalDate date = LocalDate.now(clock);
        service.applySelection(order, new BigDecimal("35.689"), new BigDecimal("51.389"), date, slot.start(), slot.end());
        Long id = orders.save(order).getId();
        em.flush();
        em.clear();
        service.update(new DeliveryScheduleDto(schedule.weekly(), List.of(new DateOverride(date, false, List.of()))));
        assertThat(service.availability().dates()).noneMatch(day -> day.date().equals(date));
        var saved = OrderMapper.INSTANCE.toOrderResponse(orders.findById(id).orElseThrow());
        assertThat(saved.deliveryLatitude()).isEqualByComparingTo("35.689");
        assertThat(saved.deliveryLongitude()).isEqualByComparingTo("51.389");
        assertThat(saved.deliveryDate()).isEqualTo(date);
        assertThat(saved.deliveryStart()).isEqualTo(slot.start());
        assertThat(saved.deliveryEnd()).isEqualTo(slot.end());
        assertThat(saved.deliveryTimezone()).isEqualTo("Asia/Tehran");
    }

    @Test
    void saleSettingsAndAppliedOrderFeesSurviveDatabaseReload() {
        sales.update(new SaleSettingsDto(new SaleSettingsDto.Shipping(true, new BigDecimal("4.00")),
                new SaleSettingsDto.Tax(true, new BigDecimal("10.00"))));
        Order order = new Order();
        OrderItem item = new OrderItem();
        item.setOrder(order);
        item.setQuantity(1L);
        item.setUnitPrice(new BigDecimal("10.05"));
        item.setTotalPrice(item.getUnitPrice());
        order.getItems().add(item);
        order.getAdjustments().add(new PriceAdjustment(PriceAdjustment.Type.DISCOUNT, new BigDecimal("-2.00")));
        Long id = orders.save(order).getId();
        em.flush();
        em.clear();
        assertThat(sales.load().tax().percentage()).isEqualByComparingTo("10.00");
        sales.update(new SaleSettingsDto(new SaleSettingsDto.Shipping(false, BigDecimal.ZERO),
                new SaleSettingsDto.Tax(false, BigDecimal.ZERO)));
        var storedOrder = orders.findById(id).orElseThrow();
        assertThat(storedOrder.getAdjustments()).extracting(PriceAdjustment::getType)
                .containsExactly(PriceAdjustment.Type.DELIVERY_FEE, PriceAdjustment.Type.TAX, PriceAdjustment.Type.DISCOUNT);
        var saved = OrderMapper.INSTANCE.toOrderResponse(storedOrder);
        assertThat(saved.shippingAmount()).isEqualByComparingTo("4.00");
        assertThat(saved.taxPercentage()).isEqualByComparingTo("10.00");
        assertThat(saved.taxAmount()).isEqualByComparingTo("1.01");
        assertThat(saved.totalPrice()).isEqualByComparingTo("13.06");
        storedOrder.getItems().get(0).setTotalPrice(new BigDecimal("20.00"));
        var edited = OrderMapper.INSTANCE.toOrderResponse(orders.update(storedOrder));
        assertThat(edited.taxAmount()).isEqualByComparingTo("2.00");
        assertThat(edited.totalPrice()).isEqualByComparingTo("24.00");
    }

    @Test
    void priceChangesUseInclusiveNonOverlappingDates() {
        ProductVariant variant = new ProductVariant();
        em.persist(variant);
        LocalDate today = LocalDate.now();
        ProductPrice initial = prices.save(price(variant, today.minusDays(5)));
        ProductPrice next = prices.save(price(variant, today));
        assertThat(initial.getEndDate()).isEqualTo(today.minusDays(1));
        next.setBasePrice(BigDecimal.TEN);
        prices.update(next);
        assertThatThrownBy(() -> prices.save(price(variant, today))).isInstanceOf(DateRangeOverlapException.class);
    }

    @ParameterizedTest
    @ValueSource(strings = {"username", "email", "phone"})
    void normalizedDuplicateIsRejectedByDatabase(String field) {
        users.save(account("alice", "alice@example.test", "123456"));
        User other = account("bob", "bob@example.test", "654321");
        switch (field) {
            case "username" -> other.setUsername(" alice ");
            case "email" -> other.setEmail("ALICE@EXAMPLE.TEST");
            case "phone" -> other.setPhoneNumber("(123) 456");
        }
        assertThatThrownBy(() -> users.save(other)).isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("409");
    }

    @Test
    void invoiceOwnerAlwaysComesFromItsOrder() {
        Order order = new Order();
        User customer = new User();
        customer.setId(42L);
        order.setUser(customer);
        order.setDeliveryLatitude(new BigDecimal("35.689"));
        order.setDeliveryLongitude(new BigDecimal("51.389"));
        order.setShippingAmount(new BigDecimal("4.00"));
        Invoice invoice = new Invoice();
        invoice.setOrder(order);
        var response = InvoiceMapper.INSTANCE.toInvoiceResponse(invoice);
        assertThat(response.userId()).isEqualTo(42L);
        assertThat(response.delivery().deliveryLatitude()).isEqualByComparingTo("35.689");
        assertThat(response.delivery().deliveryLongitude()).isEqualByComparingTo("51.389");
        assertThat(response.adjustments()).singleElement().satisfies(adjustment -> {
            assertThat(adjustment.getType()).isEqualTo(PriceAdjustment.Type.DELIVERY_FEE);
            assertThat(adjustment.getAmount()).isEqualByComparingTo("4.00");
        });
    }

    private User account(String username, String email, String phone) {
        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setPhoneNumber(phone);
        user.setPassword("test-password");
        return user;
    }

    private ProductPrice price(ProductVariant variant, LocalDate start) {
        ProductPrice price = new ProductPrice();
        price.setVariant(variant);
        price.setStartDate(start);
        price.setBasePrice(BigDecimal.ONE);
        return price;
    }
}
