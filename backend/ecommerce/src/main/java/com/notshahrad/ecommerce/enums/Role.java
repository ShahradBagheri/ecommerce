package com.notshahrad.ecommerce.enums;

public enum Role {
    ADMIN,
    USER;

    public boolean permitsSession(Role sessionRole) {
        return this == sessionRole || (this == ADMIN && sessionRole == USER);
    }
}
