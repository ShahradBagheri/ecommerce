package com.notshahrad.ecommerce.service;

import com.notshahrad.ecommerce.base.BaseService;
import com.notshahrad.ecommerce.dto.product.*;
import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.enums.ProductStockType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.io.IOException;
import org.springframework.web.multipart.MultipartFile;

public interface ProductService extends BaseService<Product,Long> {
    Product save(Product product);

    Product update(Product product);

    String replaceImage(Long id, String expectedUrl, MultipartFile image) throws IOException;

    void deleteById(Long id);

    Page<Product> criteriaSearch(ProductSearchCriteria productSearchCriteria, Pageable pageable);

    List<Product> findByType(ProductStockType stockType);

    List<Product> findStockedByCategoryAndSubcategory(Long subcategoryId, Long categoryId, Integer limit);

    Page<ProductCard> findCardByFilter(ProductCardFilter productCardFilter, Pageable pageable);
}
