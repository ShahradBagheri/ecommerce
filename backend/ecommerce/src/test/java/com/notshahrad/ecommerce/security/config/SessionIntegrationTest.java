package com.notshahrad.ecommerce.security.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.enums.Role;
import com.notshahrad.ecommerce.repository.RefreshTokenRepository;
import com.notshahrad.ecommerce.repository.UserRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Instant;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:session-tests",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.show-sql=false",
        "jwt.secret=session-integration-test-signing-key-only"
})
@AutoConfigureMockMvc
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class SessionIntegrationTest {

    private static final String ADMIN_LOGIN = """
            {"username":"operator","password":"test-password","deviceId":"admin-device"}
            """;
    private static final String STORE_LOGIN = """
            {"identifier":"customer","password":"test-password","deviceId":"store-device"}
            """;

    @Autowired private MockMvc http;
    @Autowired private ObjectMapper json;
    @Autowired private UserRepository users;
    @Autowired private RefreshTokenRepository sessions;
    @Autowired private PasswordEncoder passwords;

    @BeforeAll
    void createUsers() {
        createUser("operator", "1111111111", Role.ADMIN);
        createUser("customer", "2222222222", Role.USER);
    }

    @Test
    void adminAndStorefrontCanSignInRefreshAndSignOutIndependently() throws Exception {
        MvcResult admin = login("/auth/login", ADMIN_LOGIN, "AdminRefreshToken", "/auth");
        MvcResult customer = login("/auth/store/login", STORE_LOGIN, "StoreRefreshToken", "/auth/store");
        Cookie adminCookie = admin.getResponse().getCookie("AdminRefreshToken");
        Cookie storeCookie = customer.getResponse().getCookie("StoreRefreshToken");

        http.perform(get("/auth/validate").header(HttpHeaders.AUTHORIZATION, bearer(admin)))
                .andExpect(status().isNoContent());
        http.perform(get("/profile/me").header(HttpHeaders.AUTHORIZATION, bearer(customer)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.username").value("customer"));
        http.perform(get("/auth/validate").header(HttpHeaders.AUTHORIZATION, bearer(customer)))
                .andExpect(status().isForbidden());

        MvcResult refreshedAdmin = http.perform(post("/auth/refresh").cookie(adminCookie, storeCookie))
                .andExpect(status().isOk()).andExpect(jsonPath("$.user.username").value("operator")).andReturn();
        MvcResult refreshedCustomer = http.perform(post("/auth/store/refresh").cookie(adminCookie, storeCookie))
                .andExpect(status().isOk()).andExpect(jsonPath("$.user.username").value("customer")).andReturn();

        http.perform(post("/auth/logout").cookie(adminCookie))
                .andExpect(status().isNoContent())
                .andExpect(cookie().maxAge("AdminRefreshToken", 0))
                .andExpect(cookie().path("AdminRefreshToken", "/auth"));
        http.perform(get("/auth/validate").header(HttpHeaders.AUTHORIZATION, bearer(refreshedAdmin)))
                .andExpect(status().isUnauthorized());
        http.perform(post("/auth/refresh").cookie(adminCookie)).andExpect(status().isUnauthorized());
        http.perform(get("/profile/me").header(HttpHeaders.AUTHORIZATION, bearer(refreshedCustomer)))
                .andExpect(status().isOk());

        http.perform(post("/auth/store/logout").cookie(storeCookie))
                .andExpect(status().isNoContent())
                .andExpect(cookie().maxAge("StoreRefreshToken", 0))
                .andExpect(cookie().path("StoreRefreshToken", "/auth/store"));
        http.perform(get("/profile/me").header(HttpHeaders.AUTHORIZATION, bearer(refreshedCustomer)))
                .andExpect(status().isUnauthorized());
        http.perform(post("/auth/store/refresh").cookie(storeCookie)).andExpect(status().isUnauthorized());
    }

    @Test
    void repeatLoginCreatesIndependentSessionsAndDeviceLogoutRevokesBoth() throws Exception {
        MvcResult first = login("/auth/login", ADMIN_LOGIN, "AdminRefreshToken", "/auth");
        MvcResult second = login("/auth/login", ADMIN_LOGIN, "AdminRefreshToken", "/auth");
        assertNotEquals(first.getResponse().getCookie("AdminRefreshToken").getValue(),
                second.getResponse().getCookie("AdminRefreshToken").getValue());

        http.perform(post("/auth/logout-device").param("deviceId", "admin-device")
                        .header(HttpHeaders.AUTHORIZATION, bearer(second)))
                .andExpect(status().isNoContent());
        http.perform(get("/auth/validate").header(HttpHeaders.AUTHORIZATION, bearer(first)))
                .andExpect(status().isUnauthorized());
        http.perform(get("/auth/validate").header(HttpHeaders.AUTHORIZATION, bearer(second)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void returnsUnauthorizedForMissingCookiesAndInvalidLogin() throws Exception {
        http.perform(post("/auth/refresh")).andExpect(status().isUnauthorized());
        http.perform(post("/auth/store/refresh")).andExpect(status().isUnauthorized());
        http.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(ADMIN_LOGIN.replace("test-password", "incorrect")))
                .andExpect(status().isUnauthorized());
        http.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(ADMIN_LOGIN.replace("operator", "customer")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void anExpiredSessionCannotRefreshAndLogoutAlsoWorksWithOnlyAnAccessToken() throws Exception {
        MvcResult signedIn = login("/auth/store/login", STORE_LOGIN, "StoreRefreshToken", "/auth/store");
        http.perform(post("/auth/store/logout").header(HttpHeaders.AUTHORIZATION, bearer(signedIn)))
                .andExpect(status().isNoContent());
        http.perform(post("/auth/store/refresh").cookie(signedIn.getResponse().getCookie("StoreRefreshToken")))
                .andExpect(status().isUnauthorized());

        MvcResult expiring = login("/auth/store/login", STORE_LOGIN, "StoreRefreshToken", "/auth/store");
        var session = sessions.findAll().stream()
                .filter(row -> row.getSessionRole() == Role.USER && !row.isRevoked())
                .max(java.util.Comparator.comparingLong(row -> row.getId())).orElseThrow();
        session.setExpiryDate(Instant.now().minusSeconds(1));
        sessions.save(session);
        http.perform(post("/auth/store/refresh").cookie(expiring.getResponse().getCookie("StoreRefreshToken")))
                .andExpect(status().isUnauthorized());
    }

    private MvcResult login(String path, String credentials, String cookieName, String cookiePath) throws Exception {
        return http.perform(post(path).contentType(MediaType.APPLICATION_JSON).content(credentials))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.refreshToken").doesNotExist())
                .andExpect(cookie().httpOnly(cookieName, true))
                .andExpect(cookie().secure(cookieName, true))
                .andExpect(cookie().path(cookieName, cookiePath))
                .andExpect(cookie().maxAge(cookieName, 31_536_000))
                .andExpect(header().string(HttpHeaders.SET_COOKIE, containsString("SameSite=Lax")))
                .andReturn();
    }

    private String bearer(MvcResult result) throws Exception {
        return "Bearer " + json.readTree(result.getResponse().getContentAsString()).get("accessToken").asText();
    }

    private void createUser(String username, String phone, Role role) {
        User user = new User();
        user.setUsername(username);
        user.setPhoneNumber(phone);
        user.setPassword(passwords.encode("test-password"));
        user.setRole(role);
        users.save(user);
    }
}
