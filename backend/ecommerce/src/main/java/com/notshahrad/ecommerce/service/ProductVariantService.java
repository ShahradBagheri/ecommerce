package com.notshahrad.ecommerce.service;

import com.notshahrad.ecommerce.base.BaseService;
import com.notshahrad.ecommerce.dto.productvariant.ProductVariantResponse;
import com.notshahrad.ecommerce.dto.productvariant.ProductVariantSearchCriteria;
import com.notshahrad.ecommerce.dto.productvariant.SaveProductVariantRequest;
import com.notshahrad.ecommerce.dto.productvariant.UpdateProductVariantRequest;
import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.entity.ProductVariant;
import com.notshahrad.ecommerce.enums.ProductStockType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface ProductVariantService extends BaseService<ProductVariant,Long> {
    ProductVariant save(ProductVariant productVariant);

    ProductVariant update(ProductVariant productVariant);

    void createDefaultSharedVariant(Product product);

    Page<ProductVariant> criteriaSearch(ProductVariantSearchCriteria productVariantSearchCriteria, Pageable pageable);

    List<ProductVariant> findByProductStockType(ProductStockType stockType);
}
