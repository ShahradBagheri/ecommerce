package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.base.BaseServiceImpl;
import com.notshahrad.ecommerce.dto.productstock.ProductStockMapper;
import com.notshahrad.ecommerce.entity.ProductStock;
import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.entity.ProductPrice;
import com.notshahrad.ecommerce.entity.ProductStock;
import com.notshahrad.ecommerce.entity.ProductVariant;
import com.notshahrad.ecommerce.repository.ProductRepository;
import com.notshahrad.ecommerce.repository.ProductStockRepository;
import com.notshahrad.ecommerce.repository.ProductVariantRepository;
import com.notshahrad.ecommerce.service.ProductStockService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

@Service
public class ProductStockServiceImpl extends BaseServiceImpl<ProductStock,Long> implements ProductStockService {

    private final ProductStockRepository productStockRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository productVariantRepository;

    @Autowired
    protected ProductStockServiceImpl(ProductStockRepository productStockRepository,
                                     ProductRepository productRepository,
                                     ProductVariantRepository productVariantRepository) {
        super(productStockRepository);
        this.productStockRepository = productStockRepository;
        this.productRepository = productRepository;
        this.productVariantRepository = productVariantRepository;
    }

    @Override
    public ProductStock save(ProductStock productStock) {
        if (productStock.getProduct() == null || productStock.getProduct().getId() == null) {
            throw new IllegalArgumentException("Product is required");
        }
        var product = productRepository.findById(productStock.getProduct().getId())
                .orElseThrow(() -> new IllegalArgumentException("Product not found"));

        if (productStock.getProductVariant() == null || productStock.getProductVariant().getId() == null) {
            throw new IllegalArgumentException("ProductVariant is required");
        }
        var productVariant = productVariantRepository.findById(productStock.getProductVariant().getId())
                .orElseThrow(() -> new IllegalArgumentException("ProductVariant not found"));

        productStock.setProduct(product);
        productStock.setProductVariant(productVariant);

        return productStockRepository.save(productStock);
    }

    @Override
    public ProductStock update(ProductStock productStock) {
        if (productStock.getId() == null) {
            throw new IllegalArgumentException("ProductStock id is required for update");
        }
        ProductStock existing = repository.findById(productStock.getId())
                .orElseThrow(() -> new IllegalArgumentException("ProductStock not found"));

        if (productStock.getProduct() != null && productStock.getProduct().getId() != null) {
            existing.setProduct(productRepository.findById(productStock.getProduct().getId())
                    .orElseThrow(() -> new IllegalArgumentException("Product not found")));
        }

        if (productStock.getProductVariant() != null && productStock.getProductVariant().getId() != null) {
            existing.setProductVariant(productVariantRepository.findById(productStock.getProductVariant().getId())
                    .orElseThrow(() -> new IllegalArgumentException("ProductVariant not found")));
        }

        existing.setQuantity(productStock.getQuantity());

        return productStockRepository.save(existing);
    }

    @Override
    public ProductStock increaseStock(ProductStock productStock, java.math.BigDecimal amount) {
        ProductStock existing = repository.findById(productStock.getId())
                .orElseThrow(() -> new IllegalArgumentException("ProductStock not found"));
        existing.setQuantity(existing.getQuantity().add(amount));
        return productStockRepository.save(existing);
    }

    @Override
    public ProductStock decreaseStock(ProductStock productStock, java.math.BigDecimal amount) {
        ProductStock existing = repository.findById(productStock.getId())
                .orElseThrow(() -> new IllegalArgumentException("ProductStock not found"));
        existing.setQuantity(existing.getQuantity().subtract(amount));
        return productStockRepository.save(existing);
    }

    @Override
    public void createDefaultSharedStock(Product product) {
        ProductStock productStock = new ProductStock();
        productStock.setProduct(product);
        productStock.setQuantity(BigDecimal.ZERO);
        productStockRepository.save(productStock);
    }

    @Override
    public void changeStockToShared(Long productId) {
        var product = productRepository.findById(productId)
                .orElseThrow(() -> new IllegalArgumentException("Product not found"));
        productStockRepository.deleteByProductVariantProductId(productId);
        ProductStock productStock = new ProductStock();
        productStock.setProduct(product);
        productStock.setQuantity(BigDecimal.ZERO);
        productStockRepository.save(productStock);
    }

    @Override
    public void changeStockToVariant(Long productId) {
        productStockRepository.deleteByProductId(productId);
    }

    @Override
    public void createDefaultVariantStock(ProductVariant productVariant) {
        ProductStock productStock = new ProductStock();
        productStock.setProductVariant(productVariant);
        productStock.setQuantity(BigDecimal.ZERO);
        productStockRepository.save(productStock);
    }

    private String emptyToNull(String s) {
        return (s == null || s.isBlank()) ? null : s;
    }

    @Override
    public Page<ProductStock> findPageByProductNameAndProductVariantName(
            String productName,
            String productVariantName,
            Pageable pageable) {

        return productStockRepository.findByProductAndVariantOptional(
                productName,
                productVariantName,
                pageable
        );
    }

    @Override
    public ProductStock findByProduct(Long productId) {
        return productStockRepository.findByProductId(productId);
    }

    @Override
    public ProductStock findByProductVariant(Long productVariantId) {
        return productStockRepository.findByProductVariantId(productVariantId);
    }
}
