package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.service.SignupSmsSender;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Component
@Profile("local-signup-sms")
public class LocalSignupSmsSender implements SignupSmsSender {

    private static final Logger log = LoggerFactory.getLogger(LocalSignupSmsSender.class);

    @Override
    public void sendSignupCode(String phone, String code) {
        log.info("Local signup SMS for phone ending in {}. Verification code {}", phone.substring(phone.length() - 4), code);
    }
}
