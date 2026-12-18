package com.notshahrad.ecommerce.security.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.notshahrad.ecommerce.dto.delivery.DeliveryScheduleDto;
import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.entity.ProductPrice;
import com.notshahrad.ecommerce.entity.ProductStock;
import com.notshahrad.ecommerce.entity.ProductVariant;
import com.notshahrad.ecommerce.entity.User;
import com.notshahrad.ecommerce.enums.ProductStockType;
import com.notshahrad.ecommerce.enums.Role;
import com.notshahrad.ecommerce.repository.RefreshTokenRepository;
import com.notshahrad.ecommerce.repository.UserRepository;
import com.notshahrad.ecommerce.service.impl.DeliveryScheduleService;
import jakarta.persistence.EntityManager;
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
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.Arrays;
import java.util.List;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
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
    @Autowired private EntityManager em;
    @Autowired private DeliveryScheduleService delivery;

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
    void adminCanShopUnderTheirOwnIdentityWithIndependentStorePermissions() throws Exception {
        MvcResult staff = login("/auth/login", ADMIN_LOGIN, "AdminRefreshToken", "/auth");
        String credentials = STORE_LOGIN.replace("customer", "1111111111").replace("store-device", "admin-device");
        MvcResult shopping = login("/auth/store/login", credentials, "StoreRefreshToken", "/auth/store");
        Cookie storeCookie = shopping.getResponse().getCookie("StoreRefreshToken");

        http.perform(get("/profile/me").header(HttpHeaders.AUTHORIZATION, bearer(shopping)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.username").value("operator"));
        http.perform(get("/cart/me").header(HttpHeaders.AUTHORIZATION, bearer(shopping)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.username").value("operator"));
        http.perform(get("/cart/me/checkout-quote").header(HttpHeaders.AUTHORIZATION, bearer(shopping)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.cart.username").value("operator"));
        http.perform(get("/order/me").header(HttpHeaders.AUTHORIZATION, bearer(shopping)))
                .andExpect(status().isOk());
        http.perform(get("/admin/order/all").header(HttpHeaders.AUTHORIZATION, bearer(shopping)))
                .andExpect(status().isForbidden());
        http.perform(post("/auth/refresh").cookie(new Cookie("AdminRefreshToken", storeCookie.getValue())))
                .andExpect(status().isUnauthorized());

        MvcResult renewed = http.perform(post("/auth/store/refresh").cookie(storeCookie))
                .andExpect(status().isOk()).andExpect(jsonPath("$.user.username").value("operator")).andReturn();
        http.perform(get("/auth/validate").header(HttpHeaders.AUTHORIZATION, bearer(renewed)))
                .andExpect(status().isForbidden());
        http.perform(get("/cart/me").header(HttpHeaders.AUTHORIZATION, bearer(renewed)))
                .andExpect(status().isOk());
        http.perform(post("/auth/logout-device").param("deviceId", "admin-device")
                        .header(HttpHeaders.AUTHORIZATION, bearer(renewed)))
                .andExpect(status().isNoContent());
        http.perform(post("/auth/store/refresh").cookie(storeCookie)).andExpect(status().isUnauthorized());
        http.perform(get("/auth/validate").header(HttpHeaders.AUTHORIZATION, bearer(staff)))
                .andExpect(status().isNoContent());

        MvcResult next = login("/auth/store/login", STORE_LOGIN.replace("customer", "operator"),
                "StoreRefreshToken", "/auth/store");
        http.perform(post("/auth/store/logout").cookie(next.getResponse().getCookie("StoreRefreshToken")))
                .andExpect(status().isNoContent());
        http.perform(get("/cart/me").header(HttpHeaders.AUTHORIZATION, bearer(next)))
                .andExpect(status().isUnauthorized());
        http.perform(get("/auth/validate").header(HttpHeaders.AUTHORIZATION, bearer(staff)))
                .andExpect(status().isNoContent());
    }

    @Test
    @Transactional
    void storefrontOrderBelongsToTheAdminWhoPurchasedIt() throws Exception {
        Product product = new Product();
        product.setName("Cat food");
        product.setProductStockType(ProductStockType.VARIANT);
        em.persist(product);
        ProductVariant variant = new ProductVariant();
        variant.setProduct(product);
        em.persist(variant);
        ProductStock stock = new ProductStock();
        stock.setProductVariant(variant);
        stock.setQuantity(BigDecimal.TEN);
        em.persist(stock);
        ProductPrice price = new ProductPrice();
        price.setVariant(variant);
        price.setBasePrice(BigDecimal.TEN);
        price.setStartDate(LocalDate.now().minusDays(1));
        em.persist(price);
        var slot = new DeliveryScheduleDto.Slot(LocalTime.of(10, 0), LocalTime.of(12, 0));
        delivery.update(new DeliveryScheduleDto(Arrays.stream(DayOfWeek.values())
                .map(day -> new DeliveryScheduleDto.WeeklyDay(day, true, List.of(slot))).toList(), List.of()));
        em.flush();
        em.clear();

        var admin = users.findByUsername("operator").orElseThrow();
        String token = bearer(login("/auth/store/login", STORE_LOGIN.replace("customer", "operator"),
                "StoreRefreshToken", "/auth/store"));
        http.perform(post("/cart/add").header(HttpHeaders.AUTHORIZATION, token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"productVariantId\":" + variant.getId() + ",\"quantity\":2}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.items[0].quantity").value(2));
        LocalDate date = LocalDate.now(ZoneId.of(delivery.settings().timezone())).plusDays(1);
        http.perform(post("/cart/me/checkout").header(HttpHeaders.AUTHORIZATION, token)
                        .contentType(MediaType.APPLICATION_JSON).content("""
                            {"name":"Shopper","address":"Street","city":"City","zip":"12345",
                             "privacyPolicyAccepted":true,"deliveryLatitude":35,"deliveryLongitude":51,
                             "deliveryDate":"%s","deliveryStart":"10:00","deliveryEnd":"12:00"}
                            """.formatted(date)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.userId").value(admin.getId().intValue()));
        em.flush();
        em.clear();
        http.perform(get("/order/me").header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].items[0].quantity").value(2));
        http.perform(get("/cart/me").header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isOk()).andExpect(jsonPath("$.items").isEmpty());
        assertEquals(Role.ADMIN, users.findByUsername("operator").orElseThrow().getRole());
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
