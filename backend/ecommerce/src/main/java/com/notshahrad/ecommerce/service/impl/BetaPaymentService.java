package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.entity.Order;
import com.notshahrad.ecommerce.enums.OrderStatus;
import com.notshahrad.ecommerce.enums.PaymentStatus;
import com.notshahrad.ecommerce.repository.OrderRepository;
import com.notshahrad.ecommerce.repository.ProductStockRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.TreeMap;

@Service
@RequiredArgsConstructor
public class BetaPaymentService {
    public enum Action { APPROVE, DECLINE, RETRY, CANCEL, REFRESH }

    private final OrderRepository orders;
    private final ProductStockRepository stocks;

    @Transactional
    public Order act(Long id, Long customerId, Action action) {
        Order order = orders.findLockedById(id)
                .filter(row -> customerId.equals(row.getUser().getId()) && row.getPaymentStatus() != null)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment not found"));
        if (!pending(order) || expireIfDue(order)) return order;

        switch (action) {
            case APPROVE -> {
                if (order.getPaymentStatus() == PaymentStatus.AWAITING_PAYMENT) {
                    order.setPaymentStatus(PaymentStatus.PAID);
                    order.setStatus(OrderStatus.CONFIRMED);
                    order.setPaymentExpiresAt(null);
                    order.getStockHolds().clear();
                }
            }
            case DECLINE -> order.setPaymentStatus(PaymentStatus.FAILED);
            case RETRY -> order.setPaymentStatus(PaymentStatus.AWAITING_PAYMENT);
            case CANCEL -> release(order, PaymentStatus.CANCELLED);
            case REFRESH -> { }
        }
        return order;
    }

    @Transactional
    public void expire(Long id) {
        orders.findLockedById(id).ifPresent(this::expireIfDue);
    }

    @Transactional
    public Order cancelByAdmin(Long id) {
        Order order = orders.findLockedById(id).orElseThrow(() -> new IllegalArgumentException("Order not found"));
        if (pending(order)) {
            if (!expireIfDue(order)) release(order, PaymentStatus.CANCELLED);
        } else {
            order.setStatus(OrderStatus.CANCELLED);
        }
        return order;
    }

    private boolean pending(Order order) {
        return order.getPaymentStatus() == PaymentStatus.AWAITING_PAYMENT || order.getPaymentStatus() == PaymentStatus.FAILED;
    }

    private boolean expireIfDue(Order order) {
        if (!pending(order) || order.getPaymentExpiresAt().isAfter(Instant.now())) return false;
        release(order, PaymentStatus.EXPIRED);
        return true;
    }

    private void release(Order order, PaymentStatus reason) {
        // Acquire stock locks in the same order as checkout.
        new TreeMap<>(order.getStockHolds()).forEach((stockId, amount) -> {
            if (stocks.releaseCheckout(stockId, amount) != 1) {
                throw new IllegalStateException("Could not release reserved stock " + stockId);
            }
        });
        order.getStockHolds().clear();
        order.setPaymentExpiresAt(null);
        order.setPaymentStatus(reason);
        order.setStatus(OrderStatus.CANCELLED);
    }
}
