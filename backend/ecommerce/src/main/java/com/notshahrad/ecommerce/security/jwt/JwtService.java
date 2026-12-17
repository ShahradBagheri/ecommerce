package com.notshahrad.ecommerce.security.jwt;

import com.notshahrad.ecommerce.entity.RefreshToken;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.Key;
import java.time.Instant;
import java.util.Date;

@Service
public class JwtService {

    private static final String TOKEN_TYPE = "token_use";
    private static final String SESSION_ID = "sid";
    private final Key signingKey;
    private final long accessTokenExpiration;

    public JwtService(@Value("${jwt.secret}") String secret,
                      @Value("${jwt.access.expiration}") long accessTokenExpiration) {
        this.signingKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.accessTokenExpiration = accessTokenExpiration;
    }

    public String generateAccessToken(RefreshToken session) {
        Instant now = Instant.now();
        Instant expires = now.plusMillis(accessTokenExpiration);
        if (session.getExpiryDate().isBefore(expires)) {
            expires = session.getExpiryDate();
        }
        return Jwts.builder()
                .setSubject(session.getUser().getUsername())
                .claim(TOKEN_TYPE, "access")
                .claim(SESSION_ID, session.getId())
                .setIssuedAt(Date.from(now))
                .setExpiration(Date.from(expires))
                .signWith(signingKey, SignatureAlgorithm.HS256)
                .compact();
    }

    public AccessToken readAccessToken(String token) {
        Claims claims = Jwts.parserBuilder()
                .setSigningKey(signingKey)
                .require(TOKEN_TYPE, "access")
                .build()
                .parseClaimsJws(token)
                .getBody();
        Long sessionId = claims.get(SESSION_ID, Long.class);
        if (sessionId == null || claims.getSubject() == null || claims.getExpiration() == null) {
            throw new IllegalArgumentException("Invalid access token claims");
        }
        return new AccessToken(sessionId, claims.getSubject());
    }

    public record AccessToken(long sessionId, String username) {}
}
