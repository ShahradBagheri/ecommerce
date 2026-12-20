package com.notshahrad.ecommerce.repository;

import com.notshahrad.ecommerce.entity.PendingSignup;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface PendingSignupRepository extends JpaRepository<PendingSignup, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<PendingSignup> findByPhoneNumber(String phoneNumber);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<PendingSignup> findByVerificationId(UUID verificationId);

    @Modifying
    @Query("delete from PendingSignup signup where signup.expiresAt <= :now")
    void deleteExpired(Instant now);
}
