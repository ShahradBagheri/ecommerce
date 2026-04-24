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
    WHERE (:productName IS NULL OR :productName = '' OR LOWER(COALESCE(p.name, '')) LIKE LOWER(CONCAT('%', :productName, '%')))
    AND (:variantName IS NULL OR :variantName = '' OR LOWER(COALESCE(pv.name, '')) LIKE LOWER(CONCAT('%', :variantName, '%')))
    """)
    Page<ProductStock> findByProductAndVariantOptional(String productName, String variantName, Pageable pageable);

    ProductStock findByProductId(Long productId);

    ProductStock findByProductVariantId(Long productVariantId);
}
