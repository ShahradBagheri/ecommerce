package com.notshahrad.ecommerce.repository;

import com.notshahrad.ecommerce.dto.product.ProductCard;
import com.notshahrad.ecommerce.dto.product.ProductCardFilter;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface ProductRepositoryCustom {

    Page<ProductCard> findProductCard(ProductCardFilter filter, Pageable pageable);
}
