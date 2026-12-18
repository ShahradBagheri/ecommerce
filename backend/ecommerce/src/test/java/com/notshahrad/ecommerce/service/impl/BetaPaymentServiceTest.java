package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.entity.Order;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.enums.OrderStatus;
import com.notshahrad.ecommerce.enums.PaymentStatus;
import com.notshahrad.ecommerce.repository.OrderRepository;
import com.notshahrad.ecommerce.repository.ProductStockRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static com.notshahrad.ecommerce.service.impl.BetaPaymentService.Action.*;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class BetaPaymentServiceTest {
    private final OrderRepository orders = mock(OrderRepository.class);
    private final ProductStockRepository stocks = mock(ProductStockRepository.class);
    private final BetaPaymentService payments = new BetaPaymentService(orders, stocks);
    private final Order order = new Order();
    private final Instant deadline = Instant.now().plusSeconds(900);

    @BeforeEach
    void setup() {
        User user = new User();
        user.setId(5L);
        order.setUser(user);
        order.setStatus(OrderStatus.PENDING);
        order.setPaymentStatus(PaymentStatus.AWAITING_PAYMENT);
        order.setPaymentExpiresAt(deadline);
        order.getStockHolds().put(7L, BigDecimal.TEN);
        when(orders.findLockedById(1L)).thenReturn(Optional.of(order));
        when(stocks.releaseCheckout(7L, BigDecimal.TEN)).thenReturn(1);
    }

    @Test
    void retryKeepsOriginalDeadlineAndApprovalConsumesHoldOnce() {
        payments.act(1L, 5L, DECLINE);
        assertThat(order.getPaymentStatus()).isEqualTo(PaymentStatus.FAILED);
        assertThat(order.getStatus()).isEqualTo(OrderStatus.PENDING);
        payments.act(1L, 5L, RETRY);
        assertThat(order.getPaymentExpiresAt()).isEqualTo(deadline);
        assertThat(order.getPaymentStatus()).isEqualTo(PaymentStatus.AWAITING_PAYMENT);
        payments.act(1L, 5L, APPROVE);
        payments.act(1L, 5L, DECLINE);
        payments.expire(1L);
        assertThat(order.getStatus()).isEqualTo(OrderStatus.CONFIRMED);
        assertThat(order.getPaymentStatus()).isEqualTo(PaymentStatus.PAID);
        assertThat(order.getStockHolds()).isEmpty();
        assertThat(order.getPaymentExpiresAt()).isNull();
        verifyNoInteractions(stocks);
    }

    @Test
    void schedulerReleasesFailedOrderOnce() {
        payments.act(1L, 5L, DECLINE);
        order.setPaymentExpiresAt(Instant.EPOCH);
        when(orders.duePayments(any())).thenReturn(List.of(1L));
        new PaymentExpiryJob(orders, payments).releaseExpiredOrders();
        payments.act(1L, 5L, RETRY);
        assertThat(order.getPaymentStatus()).isEqualTo(PaymentStatus.EXPIRED);
        assertThat(order.getStatus()).isEqualTo(OrderStatus.CANCELLED);
        verify(stocks).releaseCheckout(7L, BigDecimal.TEN);
    }

    @Test
    void lateApprovalExpiresBeforeNextSweep() {
        order.setPaymentExpiresAt(Instant.EPOCH);
        payments.act(1L, 5L, APPROVE);
        assertThat(order.getPaymentStatus()).isEqualTo(PaymentStatus.EXPIRED);
        verify(stocks).releaseCheckout(7L, BigDecimal.TEN);
    }

    @Test
    void adminAndCustomerCancellationCannotDoubleRelease() {
        payments.cancelByAdmin(1L);
        payments.act(1L, 5L, CANCEL);
        payments.expire(1L);
        assertThat(order.getPaymentStatus()).isEqualTo(PaymentStatus.CANCELLED);
        verify(stocks).releaseCheckout(7L, BigDecimal.TEN);
    }

    @Test
    void rejectsAnotherCustomer() {
        assertThatThrownBy(() -> payments.act(1L, 6L, APPROVE)).isInstanceOf(ResponseStatusException.class);
        assertThat(order.getPaymentStatus()).isEqualTo(PaymentStatus.AWAITING_PAYMENT);
    }
}
