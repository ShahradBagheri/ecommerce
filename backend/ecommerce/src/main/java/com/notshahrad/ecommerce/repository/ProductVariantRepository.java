package com.notshahrad.ecommerce.repository;

import com.notshahrad.ecommerce.entity.ProductStock;
import com.notshahrad.ecommerce.entity.ProductVariant;
import com.notshahrad.ecommerce.enums.ProductStockType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProductVariantRepository extends JpaRepository<ProductVariant,Long>, JpaSpecificationExecutor<ProductVariant> {

    List<ProductVariant> findByProduct_productStockType(ProductStockType productStockType);

    List<ProductVariant> findByProductIdOrderByBaseUnitAmountAscIdAsc(Long productId);
}
