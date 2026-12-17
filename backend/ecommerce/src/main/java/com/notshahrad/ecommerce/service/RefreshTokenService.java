package com.notshahrad.ecommerce.service;

import com.notshahrad.ecommerce.entity.RefreshToken;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.enums.Role;

public interface RefreshTokenService {

    IssuedSession createSession(User user, String deviceId, String userAgent);

    RefreshToken requireActiveSession(String credential, Role role);

    boolean isActive(long id, String username);

    void revokeSession(String credential, Role role);

    void revokeAccessSession(long id, String username, Role role);

    void revokeDevice(String username, String deviceId);

    record IssuedSession(RefreshToken session, String credential) {}
}
