package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.base.BaseServiceImpl;
import com.notshahrad.ecommerce.entity.RefreshToken;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.repository.RefreshTokenRepository;
import com.notshahrad.ecommerce.repository.UserRepository;
import com.notshahrad.ecommerce.service.RefreshTokenService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Service
public class RefreshTokenServiceImpl extends BaseServiceImpl<RefreshToken,Long>  implements RefreshTokenService {

    private final RefreshTokenRepository refreshTokenRepository;
    private final UserRepository userRepository;

    @Value("${jwt.refresh.expiration}")
    private Long refreshTokenDuration;

    protected RefreshTokenServiceImpl(RefreshTokenRepository repository,
                                      UserRepository userRepository) {
        super(repository);
        this.refreshTokenRepository = repository;
        this.userRepository = userRepository;
    }

    @Override
    public RefreshToken createRefreshToken(User user, String token, String deviceId, String userAgent) {
        RefreshToken refreshToken = new RefreshToken();
        refreshToken.setUser(user);
        refreshToken.setToken(token);
        refreshToken.setExpiryDate(
                Instant.now().plusMillis(refreshTokenDuration)
        );
        refreshToken.setRevoked(false);
        refreshToken.setDeviceId(deviceId);
        refreshToken.setUserAgent(userAgent);

        return refreshTokenRepository.save(refreshToken);
    }

    @Override
    public RefreshToken verifyExpiration(RefreshToken token) {
        if (token.getExpiryDate().isBefore(Instant.now())) {
            refreshTokenRepository.delete(token);
            throw new RuntimeException("Refresh token expired");
        }

        if (token.isRevoked()) {
            throw new RuntimeException("Refresh token revoked");
        }

        return token;
    }

    @Override
    public Optional<RefreshToken> findByRefreshToken(String refreshToken) {
        return refreshTokenRepository.findByToken(refreshToken);
    }

    @Override
    public RefreshToken verifyToken(String token) {
        RefreshToken refreshToken = refreshTokenRepository
                .findByToken(token)
                .orElseThrow(() -> new RuntimeException("Token not found"));

        if (refreshToken.isRevoked()) {
            throw new RuntimeException("Token revoked");
        }
        verifyExpiration(refreshToken);

        return refreshToken;
    }

    @Override
    public List<RefreshToken> findAllByUser(User user) {
        return refreshTokenRepository.findAllByUser(user).orElseThrow(() -> new RuntimeException("User not found"));
    }

    @Override
    public void saveAll(List<RefreshToken> tokens) {
        refreshTokenRepository.saveAll(tokens);
    }

    @Override
    public Optional<RefreshToken> findByUserAndDeviceId(User user, String deviceId) {
        return refreshTokenRepository.findByUserAndDeviceId(user, deviceId);
    }

}
