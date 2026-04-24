package com.notshahrad.ecommerce.service;

import com.notshahrad.ecommerce.base.BaseService;
import com.notshahrad.ecommerce.dto.productprice.ProductPriceSearchCriteria;
import com.notshahrad.ecommerce.entity.ProductPrice;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDate;
import java.util.Optional;

public interface ProductPriceService extends BaseService<ProductPrice,Long> {
    ProductPrice save(ProductPrice productPrice);

    ProductPrice update(ProductPrice productPrice);

    Page<ProductPrice> criteriaSearch(ProductPriceSearchCriteria productPriceSearchCriteria, Pageable pageable);

}
