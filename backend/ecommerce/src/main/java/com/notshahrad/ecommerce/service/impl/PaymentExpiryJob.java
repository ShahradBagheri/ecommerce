package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
@RequiredArgsConstructor
@Slf4j
public class PaymentExpiryJob {
    private final OrderRepository orders;
    private final BetaPaymentService payments;

    @Scheduled(fixedDelay = 10000)
    public void releaseExpiredOrders() {
        for (Long id : orders.duePayments(Instant.now())) {
            try {
                payments.expire(id);
            } catch (RuntimeException ex) {
                log.error("Failed to expire order {}. Will retry on next sweep.", id, ex);
            }
        }
    }
}
