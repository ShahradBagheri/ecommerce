package com.notshahrad.ecommerce.repository;

import com.notshahrad.ecommerce.entity.ProductPrice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProductPriceRepository extends JpaRepository<ProductPrice,Long>, JpaSpecificationExecutor<ProductPrice> {

    List<ProductPrice> findByVariantId(Long variantId);

    @Query(value = "select id from product_variant where id = :variantId for update", nativeQuery = true)
    Optional<Long> lockVariant(Long variantId);
}
