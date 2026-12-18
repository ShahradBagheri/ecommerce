package com.notshahrad.ecommerce.repository;

import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.entity.ProductStock;
import com.notshahrad.ecommerce.entity.ProductVariant;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface ProductStockRepository extends JpaRepository<ProductStock,Long> {

    @Modifying(flushAutomatically = true)
    @Query("UPDATE ProductStock s SET s.quantity = s.quantity - :amount WHERE s.id = :id AND s.quantity >= :amount")
    int reserveForCheckout(@Param("id") Long id, @Param("amount") java.math.BigDecimal amount);

    @Modifying
    @Query("UPDATE ProductStock s SET s.quantity = s.quantity + :amount WHERE s.id = :id AND s.quantity IS NOT NULL")
    int releaseCheckout(Long id, java.math.BigDecimal amount);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
        UPDATE ProductStock s SET s.quantity = s.quantity + :delta, s.updatedAt = LOCAL DATETIME
        WHERE s.id = :id AND s.quantity IS NOT NULL
          AND (:delta >= 0 OR s.quantity + :delta >= 0 OR EXISTS
            (SELECT cfg.id FROM StoreSettings cfg WHERE cfg.singletonKey = 'STORE_SETTINGS' AND cfg.allowNegativeStock = true))
        """)
    int adjustQuantity(Long id, java.math.BigDecimal delta);

    @Modifying
    @Query("DELETE FROM ProductStock p WHERE p.product.id = :productId")
    void deleteByProductId(Long productId);

    @Modifying
    @Query("DELETE FROM ProductStock p WHERE p.productVariant.product.id = :productId")
    void deleteByProductVariantProductId(Long productId);

    @Query("""
    SELECT ps
    FROM ProductStock ps
    LEFT JOIN ps.product p
    LEFT JOIN ps.productVariant pv
    LEFT JOIN pv.product variantProduct
    WHERE (:productName IS NULL OR :productName = '' OR LOWER(COALESCE(p.name, variantProduct.name, '')) LIKE LOWER(CONCAT('%', :productName, '%')))
    AND (:variantName IS NULL OR :variantName = '' OR LOWER(COALESCE(pv.name, '')) LIKE LOWER(CONCAT('%', :variantName, '%')))
    """)
    Page<ProductStock> findByProductAndVariantOptional(String productName, String variantName, Pageable pageable);

    ProductStock findByProductId(Long productId);

    ProductStock findByProductVariantId(Long productVariantId);
}
