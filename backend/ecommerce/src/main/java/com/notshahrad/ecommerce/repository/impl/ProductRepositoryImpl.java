package com.notshahrad.ecommerce.repository.impl;

import com.notshahrad.ecommerce.dto.product.ProductCard;
import com.notshahrad.ecommerce.dto.product.ProductCardFilter;
import com.notshahrad.ecommerce.enums.ProductStockType;
import com.notshahrad.ecommerce.repository.ProductRepositoryCustom;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.Query;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

@Repository
public class ProductRepositoryImpl implements ProductRepositoryCustom {

    @PersistenceContext
    private EntityManager entityManager;

    @Override
    public Page<ProductCard> findProductCard(ProductCardFilter filter, Pageable pageable) {

        StringBuilder sql = new StringBuilder("""
        SELECT DISTINCT ON (p.id)
            p.id AS product_id,
            p.name AS product_name,
            p.description AS product_description,
            p.image_url AS product_image_url,
            pp.base_price,
            pp.sale_price,
            CASE
                WHEN pp.base_price > 0 THEN
                    ((pp.base_price - pp.sale_price) / pp.base_price) * 100
                ELSE 0
            END AS discount_percentage,
            COALESCE((SELECT SUM(oi.quantity) FROM order_item oi
                      JOIN product_variant sold ON sold.id = oi.product_variant_id
                      WHERE sold.product_id = p.id), 0) AS total_sold,
            p.created_at,
            CASE WHEN p.product_stock_type = :sharedMode
                 THEN COALESCE(pv.base_unit_amount > 0 AND shared_stock.quantity >= pv.base_unit_amount, FALSE)
                 ELSE COALESCE(variant_stock.quantity >= 1, FALSE) END AS has_stock,
            COALESCE(pp.sale_price, pp.base_price) AS effective_price,
            p.priority
        FROM product p
        JOIN product_variant pv ON pv.product_id = p.id
        JOIN product_price pp ON pp.id = (
            SELECT current_price.id FROM product_price current_price
            WHERE current_price.variant_id = pv.id AND current_price.start_date <= CURRENT_DATE
              AND (current_price.end_date IS NULL OR current_price.end_date >= CURRENT_DATE)
            ORDER BY current_price.start_date DESC, current_price.id DESC LIMIT 1
        )
        LEFT JOIN product_stock shared_stock ON shared_stock.product_id = p.id
        LEFT JOIN product_stock variant_stock ON variant_stock.product_variant_id = pv.id
        JOIN subcategory sc ON p.subcategory_id = sc.id
        JOIN category c ON sc.category_id = c.id
        WHERE
            pp.start_date <= CURRENT_DATE
            AND (pp.end_date IS NULL OR pp.end_date >= CURRENT_DATE)
    """);

        if (filter != null && filter.name() != null && !filter.name().isBlank()) {
            sql.append(" AND LOWER(p.name) LIKE LOWER(CONCAT('%', :name, '%')) ");
        }
        if (filter != null && filter.subcategoryId() != null) {
            sql.append(" AND sc.id = :subcategoryId ");
        }

        if (filter != null && filter.categoryId() != null) {
            sql.append(" AND c.id = :categoryId ");
        }

        sql.append(" ORDER BY p.id, ");

        if (filter != null && filter.productSortType() != null) {
            switch (filter.productSortType()) {
                case TOP_SELLERS -> sql.append(" total_sold DESC, ");
                case NEW -> sql.append(" p.created_at DESC, ");
                default -> {}
            }
        }

        sql.append("""
        has_stock DESC,
        effective_price ASC,
        p.priority ASC
    """);

        Query query = entityManager.createNativeQuery(sql.toString());
        query.setParameter("sharedMode", ProductStockType.SHARED.ordinal());
        if (filter != null && filter.name() != null && !filter.name().isBlank()) {
            query.setParameter("name", filter.name());
        }

        if (filter != null && filter.subcategoryId() != null) {
            query.setParameter("subcategoryId", filter.subcategoryId());
        }

        if (filter != null && filter.categoryId() != null) {
            query.setParameter("categoryId", filter.categoryId());
        }
        query.setFirstResult((int) pageable.getOffset());
        query.setMaxResults(pageable.getPageSize());

        List<Object[]> results = query.getResultList();

        List<ProductCard> productCards = results.stream()
                .map(r -> new ProductCard(
                        ((Number) r[0]).longValue(),
                        (String) r[1],
                        (String) r[2],
                        (String) r[3],
                        (BigDecimal) r[4],
                        (BigDecimal) r[5],
                        r[6] != null ? ((Number) r[6]).longValue() : null,
                        mapBoolean(r[9])
                ))
                .toList();

        StringBuilder countSql = new StringBuilder("""
        SELECT COUNT(DISTINCT p.id)
        FROM product p
        JOIN product_variant pv ON pv.product_id = p.id
        JOIN product_price pp ON pp.variant_id = pv.id
        JOIN subcategory sc ON p.subcategory_id = sc.id
        JOIN category c ON sc.category_id = c.id
        WHERE
            pp.start_date <= CURRENT_DATE
            AND (pp.end_date IS NULL OR pp.end_date >= CURRENT_DATE)
    """);
        if (filter != null && filter.name() != null && !filter.name().isBlank()) {
            countSql.append(" AND LOWER(p.name) LIKE LOWER(CONCAT('%', :name, '%')) ");
        }
        if (filter != null && filter.subcategoryId() != null) {
            countSql.append(" AND sc.id = :subcategoryId ");
        }

        if (filter != null && filter.categoryId() != null) {
            countSql.append(" AND c.id = :categoryId ");
        }

        Query countQuery = entityManager.createNativeQuery(countSql.toString());

        if (filter != null && filter.name() != null && !filter.name().isBlank()) {
            countQuery.setParameter("name", filter.name());
        }

        if (filter != null && filter.subcategoryId() != null) {
            countQuery.setParameter("subcategoryId", filter.subcategoryId());
        }

        if (filter != null && filter.categoryId() != null) {
            countQuery.setParameter("categoryId", filter.categoryId());
        }

        Number total = (Number) countQuery.getSingleResult();
        long totalCount = total.longValue();

        return new PageImpl<>(productCards, pageable, totalCount);
    }


    private Boolean mapBoolean(Object value) {
        if (value instanceof Boolean b) return b;
        if (value instanceof Number n) return n.intValue() == 1;
        return false;
    }
}
