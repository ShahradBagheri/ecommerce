package com.notshahrad.ecommerce.repository;

import com.notshahrad.ecommerce.entity.RefreshToken;
import com.notshahrad.ecommerce.enums.Role;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.Optional;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {

    @EntityGraph(attributePaths = "user")
    Optional<RefreshToken> findByTokenAndSessionRoleAndRevokedFalseAndExpiryDateAfter(String token, Role role, Instant now);

    @Query("""
            select count(s) > 0 from RefreshToken s
            where s.id = :id and s.user.username = :username and s.sessionRole = s.user.role
            and s.revoked = false and s.expiryDate > :now
            """)
    boolean isActive(long id, String username, Instant now);

    @Modifying
    @Query("""
            update RefreshToken s set s.revoked = true
            where s.token = :token and s.revoked = false
            and s.sessionRole = :role
            """)
    void revokeSession(String token, Role role);

    @Modifying
    @Query("""
            update RefreshToken s set s.revoked = true
            where s.id = :id and s.revoked = false and s.sessionRole = :role
            and s.user.id in (select u.id from User u where u.username = :username)
            """)
    void revokeAccessSession(long id, String username, Role role);

    @Modifying
    @Query("""
            update RefreshToken s set s.revoked = true
            where s.deviceId = :deviceId and s.revoked = false
            and s.user.id in (select u.id from User u where u.username = :username)
            """)
    void revokeDevice(String username, String deviceId);
}
