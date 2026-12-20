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
                      JOIN orders o ON o.id = oi.order_id
                      WHERE sold.product_id = p.id AND o.status <> 'CANCELLED'), 0) AS total_sold,
            p.created_at,
            CASE WHEN p.product_stock_type = :sharedMode
                 THEN COALESCE(pv.base_unit_amount > 0 AND shared_stock.quantity >= pv.base_unit_amount, FALSE)
                 ELSE COALESCE(variant_stock.quantity >= 1, FALSE) END AS has_stock,
            COALESCE(pp.sale_price, pp.base_price) AS effective_price,
            p.priority,
            p.description_formatted,
            pv.id AS chosen_variant_id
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

        java.util.Map<String, Object> parameters = new java.util.HashMap<>();
        parameters.put("sharedMode", ProductStockType.SHARED.ordinal());
        if (filter != null) {
            if (filter.name() != null && !filter.name().isBlank()) {
                sql.append(" AND LOWER(p.name) LIKE LOWER(CONCAT('%', :name, '%')) ");
                parameters.put("name", filter.name());
            }
            if (filter.subcategoryId() != null) {
                sql.append(" AND sc.id = :subcategoryId ");
                parameters.put("subcategoryId", filter.subcategoryId());
            }
            if (filter.categoryId() != null) {
                sql.append(" AND c.id = :categoryId ");
                parameters.put("categoryId", filter.categoryId());
            }
            if (filter.categoryIds() != null && !filter.categoryIds().isEmpty()) {
                sql.append(" AND c.id IN (:categoryIds) ");
                parameters.put("categoryIds", filter.categoryIds());
            }
            if (filter.productIds() != null && !filter.productIds().isEmpty()) {
                sql.append(" AND p.id IN (:productIds) ");
                parameters.put("productIds", filter.productIds());
            }
            if (filter.subcategoryIds() != null && !filter.subcategoryIds().isEmpty()) {
                sql.append(" AND sc.id IN (:subcategoryIds) ");
                parameters.put("subcategoryIds", filter.subcategoryIds());
            }
            if (filter.brandIds() != null && !filter.brandIds().isEmpty()) {
                sql.append(" AND p.brand_id IN (:brandIds) ");
                parameters.put("brandIds", filter.brandIds());
            }
            if (filter.excludeProductId() != null) {
                sql.append(" AND p.id <> :excludeProductId ");
                parameters.put("excludeProductId", filter.excludeProductId());
            }
        }

        // Select the best available priced variant first, then rank the distinct products globally.
        sql.append(" ORDER BY p.id, has_stock DESC, effective_price ASC, chosen_variant_id ASC");
        String cards = " FROM (" + sql + ") cards";
        if (filter != null && Boolean.TRUE.equals(filter.soldOnly())) cards += " WHERE total_sold > 0";
        String order = " ORDER BY product_id ASC";
        if (filter != null && filter.productSortType() != null) {
            switch (filter.productSortType()) {
                case TOP_SELLERS -> order = " ORDER BY total_sold DESC, product_id ASC";
                case NEW -> order = " ORDER BY created_at DESC, product_id DESC";
                default -> {}
            }
        }

        Query query = entityManager.createNativeQuery("SELECT *" + cards + order);
        parameters.forEach(query::setParameter);
        if (pageable.isPaged()) {
            query.setFirstResult((int) pageable.getOffset());
            query.setMaxResults(pageable.getPageSize());
        }

        List<Object[]> results = query.getResultList();
        List<ProductCard> productCards = results.stream()
                .map(r -> new ProductCard(
                        ((Number) r[0]).longValue(),
                        (String) r[1],
                        com.notshahrad.ecommerce.util.ProductDescription.text((String) r[2], mapBoolean(r[12])),
                        (String) r[3],
                        (BigDecimal) r[4],
                        (BigDecimal) r[5],
                        r[6] != null ? ((Number) r[6]).longValue() : null,
                        mapBoolean(r[9])
                ))
                .toList();

        Query countQuery = entityManager.createNativeQuery("SELECT COUNT(*)" + cards);
        parameters.forEach(countQuery::setParameter);
        Number total = (Number) countQuery.getSingleResult();
        return new PageImpl<>(productCards, pageable, total.longValue());
    }

    private Boolean mapBoolean(Object value) {
        if (value instanceof Boolean b) return b;
        if (value instanceof Number n) return n.intValue() == 1;
        return false;
    }
}
