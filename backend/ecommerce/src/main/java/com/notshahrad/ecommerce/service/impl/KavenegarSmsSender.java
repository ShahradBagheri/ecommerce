package com.notshahrad.ecommerce.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.notshahrad.ecommerce.service.SignupSmsSender;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

import java.net.http.HttpClient;
import java.time.Duration;
import java.time.Instant;

@Component
@Profile("!local-signup-sms")
public class KavenegarSmsSender implements SignupSmsSender {

    private final RestClient client;
    private final String apiKey;
    private final String template;
    private final int sendsPerMinute;
    private Instant windowEndsAt = Instant.EPOCH;
    private int sendsThisWindow;

    public KavenegarSmsSender(RestClient.Builder builder,
                             @Value("${KAVENEGAR_API_KEY:}") String apiKey,
                             @Value("${KAVENEGAR_SIGNUP_TEMPLATE:}") String template,
                             @Value("${KAVENEGAR_SIGNUP_SENDS_PER_MINUTE:30}") int sendsPerMinute) {
        var requestFactory = new JdkClientHttpRequestFactory(HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(3)).build());
        requestFactory.setReadTimeout(Duration.ofSeconds(5));
        this.client = builder.baseUrl("https://api.kavenegar.com/v1").requestFactory(requestFactory).build();
        this.apiKey = apiKey;
        this.template = template;
        this.sendsPerMinute = sendsPerMinute;
    }

    @Override
    public void sendSignupCode(String phone, String code) {
        if (apiKey.isBlank() || template.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "SMS verification is unavailable");
        }
        reserveSend();
        var body = new LinkedMultiValueMap<String, String>();
        body.add("receptor", phone.startsWith("+") ? "00" + phone.substring(1) : phone);
        body.add("token", code);
        body.add("template", template);
        body.add("type", "sms");

        // Provider errors can contain the API key, recipient or code. Keep them out of HTTP errors and logs.
        JsonNode response;
        try {
            response = client.post().uri("/{key}/verify/lookup.json", apiKey)
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(body).retrieve().body(JsonNode.class);
        } catch (RestClientException ex) {
            throw deliveryUnavailable();
        }
        if (response == null || response.path("return").path("status").asInt() != 200
                || response.path("entries").path(0).path("messageid").asLong() <= 0) {
            throw deliveryUnavailable();
        }
    }

    private synchronized void reserveSend() {
        Instant now = Instant.now();
        if (!now.isBefore(windowEndsAt)) {
            windowEndsAt = now.plusSeconds(60);
            sendsThisWindow = 0;
        }
        if (sendsThisWindow >= sendsPerMinute) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Please wait before requesting another code");
        }
        sendsThisWindow++;
    }

    private ResponseStatusException deliveryUnavailable() {
        return new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Could not send the verification SMS");
    }
}
