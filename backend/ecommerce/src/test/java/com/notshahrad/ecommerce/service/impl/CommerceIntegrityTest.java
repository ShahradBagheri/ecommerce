package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.dto.invoice.InvoiceMapper;
import com.notshahrad.ecommerce.entity.*;
import com.notshahrad.ecommerce.exception.DateRangeOverlapException;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.*;

@DataJpaTest(showSql = false, properties = {
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
@Import({ProductPriceServiceImpl.class, UserServiceImpl.class})
class CommerceIntegrityTest {
    @Autowired EntityManager em;
    @Autowired ProductPriceServiceImpl prices;
    @Autowired UserServiceImpl users;

    @Test
    void priceChangesUseInclusiveNonOverlappingDates() {
        ProductVariant variant = new ProductVariant();
        em.persist(variant);
        LocalDate today = LocalDate.now();
        ProductPrice initial = prices.save(price(variant, today.minusDays(5)));
        ProductPrice next = prices.save(price(variant, today));
        assertThat(initial.getEndDate()).isEqualTo(today.minusDays(1));
        next.setBasePrice(BigDecimal.TEN);
        prices.update(next);
        assertThatThrownBy(() -> prices.save(price(variant, today))).isInstanceOf(DateRangeOverlapException.class);
    }

    @ParameterizedTest
    @ValueSource(strings = {"username", "email", "phone"})
    void normalizedDuplicateIsRejectedByDatabase(String field) {
        users.save(account("alice", "alice@example.test", "123456"));
        User other = account("bob", "bob@example.test", "654321");
        switch (field) {
            case "username" -> other.setUsername(" alice ");
            case "email" -> other.setEmail("ALICE@EXAMPLE.TEST");
            case "phone" -> other.setPhoneNumber("(123) 456");
        }
        assertThatThrownBy(() -> users.save(other)).isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("409");
    }

    @Test
    void invoiceOwnerAlwaysComesFromItsOrder() {
        Order order = new Order();
        User customer = new User();
        customer.setId(42L);
        order.setUser(customer);
        Invoice invoice = new Invoice();
        invoice.setOrder(order);
        assertThat(InvoiceMapper.INSTANCE.toInvoiceResponse(invoice).userId()).isEqualTo(42L);
    }

    private User account(String username, String email, String phone) {
        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setPhoneNumber(phone);
        user.setPassword("test-password");
        return user;
    }

    private ProductPrice price(ProductVariant variant, LocalDate start) {
        ProductPrice price = new ProductPrice();
        price.setVariant(variant);
        price.setStartDate(start);
        price.setBasePrice(BigDecimal.ONE);
        return price;
    }
}
