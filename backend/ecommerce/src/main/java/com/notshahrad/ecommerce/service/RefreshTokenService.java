package com.notshahrad.ecommerce.service;

import com.notshahrad.ecommerce.entity.RefreshToken;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.enums.Role;

import java.util.Optional;

public interface RefreshTokenService {

    IssuedSession createSession(User user, Role sessionRole, String deviceId, String userAgent);

    RefreshToken requireActiveSession(String credential, Role role);

    Optional<Role> activeRole(long id, String username);

    void revokeSession(String credential, Role role);

    void revokeAccessSession(long id, String username, Role role);

    void revokeDevice(String username, String deviceId, Role role);

    record IssuedSession(RefreshToken session, String credential) {}
}
