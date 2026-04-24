package com.notshahrad.ecommerce.controller;

import com.notshahrad.ecommerce.dto.productstock.ProductStockMapper;
import com.notshahrad.ecommerce.dto.productstock.ProductStockResponse;
import com.notshahrad.ecommerce.entity.ProductStock;
import com.notshahrad.ecommerce.service.ProductStockService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/product-stock")
public class ProductStockController {

    private final ProductStockService productStockService;
    private final ProductStockMapper productStockMapper;

    @Autowired
    public ProductStockController(ProductStockService productStockService,
                                  ProductStockMapper productStockMapper) {
        this.productStockService = productStockService;
        this.productStockMapper = productStockMapper;
    }

    @GetMapping("/all")
    public ResponseEntity<List<ProductStockResponse>> loadAll() {
        List<ProductStockResponse> productStockResponses = productStockService.findAll().stream()
                .map(productStockMapper::productStockToProductStockResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok().body(productStockResponses);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProductStockResponse> loadById(@PathVariable Long id) {
        ProductStock productStock = productStockService.findById(id).orElseThrow();
        ProductStockResponse productStockResponse = productStockMapper.productStockToProductStockResponse(productStock);
        return ResponseEntity.ok().body(productStockResponse);
    }

    @GetMapping("/search")
    public ResponseEntity<Page<ProductStockResponse>> search(String productName, String productVariantName, Pageable pageable) {
        Page<ProductStock> productStockPage = productStockService.findPageByProductNameAndProductVariantName(productName,productVariantName,pageable);
        Page<ProductStockResponse> productStockResponses = productStockPage.map(productStockMapper::productStockToProductStockResponse);
        return ResponseEntity.ok().body(productStockResponses);
    }

}
