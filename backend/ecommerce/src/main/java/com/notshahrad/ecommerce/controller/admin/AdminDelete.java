package com.notshahrad.ecommerce.controller.admin;

import org.hibernate.TransientObjectException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.InvalidDataAccessApiUsageException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

@Component
public class AdminDelete {
    public enum RecordType {
        CATEGORY("category", new Reference("subcategory", "category_id", "subcategory", "name"),
                new Reference("showcase_item", "category_id", "showcase item", "caption")),
        SUBCATEGORY("subcategory", new Reference("product", "subcategory_id", "product", "name"),
                new Reference("showcase_item", "subcategory_id", "showcase item", "caption")),
        BRAND("brand", new Reference("product", "brand_id", "product", "name"),
                new Reference("showcase_item", "brand_id", "showcase item", "caption")),
        UNIT("unit", new Reference("product", "base_unit_id", "product", "name"),
                new Reference("product_variant", "unit_id", "product variant", "name")),
        PRODUCT("product", new Reference("product_variant", "product_id", "product variant", "name"),
                new Reference("product_stock", "product_id", "stock record", null),
                new Reference("stock_movement", "product_id", "stock movement", null),
                new Reference("showcase_item", "product_id", "showcase item", "caption")),
        VARIANT("product variant", new Reference("product_price", "variant_id", "price", null),
                new Reference("product_stock", "product_variant_id", "stock record", null),
                new Reference("stock_movement", "variant_id", "stock movement", null),
                new Reference("cart_item", "product_variant_id", "cart item", null),
                new Reference("order_item", "product_variant_id", "order item", null),
                new Reference("invoice_item", "product_variant_id", "invoice item", null)),
        MOVEMENT_TYPE("movement type", new Reference("stock_movement", "movement_type_id", "stock movement", null)),
        ORDER("order", new Reference("invoice", "order_id", "invoice", null));

        private final String label;
        private final List<Reference> references;

        RecordType(String label, Reference... references) {
            this.label = label;
            this.references = List.of(references);
        }
    }

    private record Reference(String table, String foreignKey, String label, String nameColumn) {}

    static class Blocked extends RuntimeException {
        Blocked(String message, Throwable cause) {
            super(message, cause);
        }
    }

    private static final int EXAMPLES_PER_TYPE = 3;
    private final JdbcTemplate jdbc;

    public AdminDelete(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void run(RecordType type, long id, Runnable delete) {
        try {
            delete.run();
        } catch (DataIntegrityViolationException | InvalidDataAccessApiUsageException error) {
            Throwable cause = error.getMostSpecificCause();
            boolean foreignKeyViolation = cause instanceof SQLException sql && "23503".equals(sql.getSQLState());
            // Hibernate can also reject a delete before issuing SQL when a loaded child references the parent.
            if (!foreignKeyViolation && !(cause instanceof TransientObjectException)) throw error;

            // The delete transaction has rolled back. Look up references in the current data.
            List<String> blockers = new ArrayList<>();
            for (Reference reference : type.references) {
                String nameColumn = reference.nameColumn() == null ? "null" : reference.nameColumn();
                List<String> matches = jdbc.query("""
                        select id, %s as display_name from %s where %s = ? order by id limit ?
                        """.formatted(nameColumn, reference.table(), reference.foreignKey()), (row, index) -> {
                    String record = reference.label() + " #" + row.getLong("id");
                    String name = row.getString("display_name");
                    return name == null || name.isBlank() ? record : record + " (" + name.strip() + ")";
                }, id, EXAMPLES_PER_TYPE + 1);
                blockers.addAll(matches.subList(0, Math.min(matches.size(), EXAMPLES_PER_TYPE)));
                if (matches.size() > EXAMPLES_PER_TYPE) blockers.add("more records of this type");
            }
            if (blockers.isEmpty() && !foreignKeyViolation) throw error;
            String parent = type.label + " #" + id;
            String reason = blockers.isEmpty() ? "other records still reference it" : "it is used by "
                    + String.join(", ", blockers);
            throw new Blocked("Cannot delete " + parent + " because " + reason
                    + ". Remove or update the linked records before trying again.", error);
        }
    }
}
