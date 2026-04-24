package com.notshahrad.ecommerce.service;

import com.notshahrad.ecommerce.base.BaseService;
import com.notshahrad.ecommerce.entity.RefreshToken;
import com.notshahrad.ecommerce.entity.User;

import java.util.List;
import java.util.Optional;

public interface RefreshTokenService extends BaseService<RefreshToken,Long> {

    RefreshToken createRefreshToken(User user, String token, String deviceId, String userAgent);

    RefreshToken verifyExpiration(RefreshToken token);

    Optional<RefreshToken> findByRefreshToken(String refreshToken);

    RefreshToken verifyToken(String token);

    List<RefreshToken> findAllByUser(User user);

    void saveAll(List<RefreshToken> tokens);

    Optional<RefreshToken> findByUserAndDeviceId(User user, String deviceId);
}
