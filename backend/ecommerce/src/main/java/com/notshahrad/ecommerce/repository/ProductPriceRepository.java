package com.notshahrad.ecommerce.repository;

import com.notshahrad.ecommerce.entity.ProductPrice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Optional;

@Repository
public interface ProductPriceRepository extends JpaRepository<ProductPrice,Long>, JpaSpecificationExecutor<ProductPrice> {

    @Query("""
SELECT COUNT(r) > 0
FROM ProductPrice r
WHERE
    (r.variant.id = :variantId)
    AND
    (r.startDate <= :newTo OR :newTo IS NULL)
    AND
    (r.endDate IS NULL OR r.endDate >= :newFrom)
""")
    boolean existsOverlap(LocalDate newFrom, LocalDate newTo, Long variantId);

    Optional<ProductPrice> findTopByStartDateLessThanAndVariant_IdOrderByStartDateDesc(LocalDate startDate, Long variantId);
}
