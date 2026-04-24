package com.notshahrad.ecommerce.service;

import com.notshahrad.ecommerce.base.BaseService;
import com.notshahrad.ecommerce.dto.product.UpdateProductRequest;
import com.notshahrad.ecommerce.dto.productstock.ChangeProductStockRequest;
import com.notshahrad.ecommerce.dto.productstock.ProductStockResponse;
import com.notshahrad.ecommerce.dto.productstock.SaveProductStockRequest;
import com.notshahrad.ecommerce.dto.productstock.UpdateProductStockRequest;
import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.entity.ProductStock;
import com.notshahrad.ecommerce.entity.ProductVariant;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface ProductStockService extends BaseService<ProductStock,Long> {
    ProductStock save(ProductStock productStock);

    ProductStock update(ProductStock productStock);

    ProductStock increaseStock(ProductStock productStock, java.math.BigDecimal amount);

    ProductStock decreaseStock(ProductStock productStock, java.math.BigDecimal amount);

    void createDefaultSharedStock(Product product);

    void changeStockToShared(Long productId);

    void changeStockToVariant(Long productId);

    void createDefaultVariantStock(ProductVariant productVariant);

    Page<ProductStock> findPageByProductNameAndProductVariantName(String productName, String productVariantName, Pageable pageable);

    ProductStock findByProduct(Long productId);

    ProductStock findByProductVariant(Long productVariantId);
}
