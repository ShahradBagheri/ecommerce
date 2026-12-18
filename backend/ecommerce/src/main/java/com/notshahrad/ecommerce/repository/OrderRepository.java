package com.notshahrad.ecommerce.repository;

import com.notshahrad.ecommerce.entity.Order;
import com.notshahrad.ecommerce.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import java.time.Instant;
import java.util.Optional;
import java.util.List;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Order> findLockedById(Long id);

    @Query("select o.id from Order o where o.paymentExpiresAt <= :now order by o.paymentExpiresAt")
    List<Long> duePayments(Instant now);

    List<Order> findByUserOrderByOrderDateDesc(User user);
}
