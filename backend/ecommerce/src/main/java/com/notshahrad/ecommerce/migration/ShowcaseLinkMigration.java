package com.notshahrad.ecommerce.migration;

import org.springframework.beans.factory.InitializingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.DependsOn;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

@Component
@DependsOn("entityManagerFactory")
@ConditionalOnProperty(name = "spring.jpa.properties.hibernate.dialect", havingValue = "org.hibernate.dialect.PostgreSQLDialect")
public class ShowcaseLinkMigration implements InitializingBean {
    private final JdbcTemplate jdbc;

    public ShowcaseLinkMigration(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void afterPropertiesSet() throws IOException {
        jdbc.execute(new ClassPathResource("db/showcase-links.sql").getContentAsString(StandardCharsets.UTF_8));
    }
}
