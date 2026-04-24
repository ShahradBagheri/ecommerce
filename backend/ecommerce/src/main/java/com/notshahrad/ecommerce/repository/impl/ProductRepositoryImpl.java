package com.notshahrad.ecommerce.repository.impl;

import com.notshahrad.ecommerce.dto.product.ProductCard;
import com.notshahrad.ecommerce.dto.product.ProductCardFilter;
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
                p.image_url AS product_image_url,
                pp.base_price,
                pp.sale_price,
                CASE
                    WHEN pp.base_price > 0 THEN
                        ((pp.base_price - pp.sale_price) / pp.base_price) * 100
                    ELSE 0
                END AS discount_percentage,
                COALESCE(sales.total_sold, 0) AS total_sold,
                p.created_at,
                CASE WHEN ps.quantity > 0 THEN TRUE ELSE FALSE END AS has_stock
            FROM product p
            JOIN product_variant pv ON pv.product_id = p.id
            JOIN product_price pp ON pp.variant_id = pv.id
            JOIN product_stock ps ON ps.product_id = p.id
            JOIN subcategory sc ON p.subcategory_id = sc.id
            JOIN category c ON sc.category_id = c.id
            LEFT JOIN LATERAL (
                SELECT SUM(oi.quantity) AS total_sold
                FROM order_item oi
                JOIN product_variant pv2 ON oi.product_variant_id = pv2.id
                WHERE pv2.product_id = p.id
            ) sales ON true
            WHERE
                pp.start_date <= CURRENT_DATE
                AND (pp.end_date IS NULL OR pp.end_date >= CURRENT_DATE)
                AND (CAST(:name AS TEXT) IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', :name, '%')))
                AND (CAST(:subcategoryId AS BIGINT) IS NULL OR sc.id = :subcategoryId)
                AND (CAST(:categoryId AS BIGINT) IS NULL OR c.id = :categoryId)
        """);
        sql.append(" ORDER BY p.id, ");

        if (filter != null && filter.productSortType() != null) {
            switch (filter.productSortType()) {
                case TOP_SELLERS -> sql.append(" total_sold DESC, ");
                case NEW -> sql.append(" p.created_at DESC, ");
                default -> {}
            }
        }

        sql.append("""
            (ps.quantity > 0) DESC,
            COALESCE(pp.sale_price, pp.base_price) ASC,
            p.priority ASC
        """);

        Query query = entityManager.createNativeQuery(sql.toString());

        query.setParameter("name",
                filter != null ? filter.name() : null);
        query.setParameter("subcategoryId",
                filter != null ? filter.subcategoryId() : null);
        query.setParameter("categoryId",
                filter != null ? filter.categoryId() : null);

        query.setFirstResult((int) pageable.getOffset());
        query.setMaxResults(pageable.getPageSize());

        @SuppressWarnings("unchecked")
        List<Object[]> results = query.getResultList();

        List<ProductCard> productCards = results.stream()
                .map(r -> new ProductCard(
                        ((Number) r[0]).longValue(), // id
                        (String) r[1],               // name
                        (String) r[2],               // image_url
                        (BigDecimal) r[3],           // base_price
                        (BigDecimal) r[4],           // sale_price
                        r[5] != null ? ((Number) r[5]).longValue() : null, // discount %
                        mapBoolean(r[8])             // has_stock
                ))
                .toList();

        String countSql = """
            SELECT COUNT(DISTINCT p.id)
            FROM product p
            JOIN product_variant pv ON pv.product_id = p.id
            JOIN product_price pp ON pp.variant_id = pv.id
            JOIN subcategory sc ON p.subcategory_id = sc.id
            JOIN category c ON sc.category_id = c.id
            WHERE
                pp.start_date <= CURRENT_DATE
                AND (pp.end_date IS NULL OR pp.end_date >= CURRENT_DATE)
                AND (CAST(:name AS TEXT) IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', :name, '%')))
                AND (CAST(:subcategoryId AS BIGINT) IS NULL OR sc.id = :subcategoryId)
                AND (CAST(:categoryId AS BIGINT) IS NULL OR c.id = :categoryId)
        """;

        Query countQuery = entityManager.createNativeQuery(countSql);

        countQuery.setParameter("name",
                filter != null ? filter.name() : null);
        countQuery.setParameter("subcategoryId",
                filter != null ? filter.subcategoryId() : null);
        countQuery.setParameter("categoryId",
                filter != null ? filter.categoryId() : null);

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
