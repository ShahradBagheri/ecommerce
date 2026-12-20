package com.notshahrad.ecommerce.service;

public interface SignupSmsSender {

    void sendSignupCode(String phone, String code);
}
