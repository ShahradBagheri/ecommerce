package com.notshahrad.ecommerce.migration;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

/** Apply the storefront campaign once, after Hibernate has created the new columns. */
@Component
@ConditionalOnProperty(name = "file.upload-dir", havingValue = "/var/lib/ecommerce-api/uploads")
public class FoodShowcaseMigration implements ApplicationRunner {
    private final JdbcTemplate jdbc;

    public FoodShowcaseMigration(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    @Transactional(rollbackFor = IOException.class)
    public void run(ApplicationArguments args) throws IOException {
        jdbc.execute("CREATE TABLE IF NOT EXISTS applied_store_migration " +
                "(name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
        int inserted = jdbc.update("INSERT INTO applied_store_migration (name) VALUES (?) ON CONFLICT DO NOTHING",
                "royal-canin-food-showcases");
        if (inserted == 1) {
            jdbc.execute(new ClassPathResource("db/food-showcases.sql").getContentAsString(StandardCharsets.UTF_8));
        }
    }
}
