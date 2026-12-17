package com.notshahrad.ecommerce.repository;

import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.entity.Subcategory;
import com.notshahrad.ecommerce.enums.ProductStockType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProductRepository extends JpaRepository<Product,Long>, JpaSpecificationExecutor<Product>,ProductRepositoryCustom  {

    boolean existsByBrandId(Long brandId);

    List<Product> findByProductStockType(ProductStockType productStockType);

}
