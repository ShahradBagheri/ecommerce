package com.notshahrad.ecommerce.controller;

import com.notshahrad.ecommerce.dto.product.ProductResponse;
import com.notshahrad.ecommerce.dto.product.ProductSearchCriteria;
import com.notshahrad.ecommerce.dto.productvariant.ProductVariantMapper;
import com.notshahrad.ecommerce.dto.productvariant.ProductVariantResponse;
import com.notshahrad.ecommerce.dto.productvariant.ProductVariantSearchCriteria;
import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.entity.ProductVariant;
import com.notshahrad.ecommerce.enums.ProductStockType;
import com.notshahrad.ecommerce.service.ProductVariantService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/product-variant")
public class ProductVariantController {

    private final ProductVariantService productVariantService;
    private final ProductVariantMapper productVariantMapper;

    @Autowired
    public ProductVariantController(ProductVariantService productVariantService,
                                    ProductVariantMapper productVariantMapper) {
        this.productVariantService = productVariantService;
        this.productVariantMapper = productVariantMapper;
    }

    @GetMapping("/all")
    public ResponseEntity<List<ProductVariantResponse>> loadAll() {
        List<ProductVariantResponse> productVariantResponses = productVariantService.findAll().stream()
                .map(productVariantMapper::productVariantToProductVariantResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok().body(productVariantResponses);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProductVariantResponse> loadById(@PathVariable Long id) {
        ProductVariant productVariant = productVariantService.findById(id).orElseThrow();
        ProductVariantResponse productVariantResponse = productVariantMapper.productVariantToProductVariantResponse(productVariant);
        return ResponseEntity.ok().body(productVariantResponse);
    }

    @GetMapping("/search")
    public ResponseEntity<Page<ProductVariantResponse>> search(ProductVariantSearchCriteria productVariantSearchCriteria,
                                                               Pageable pageable) {
        Page<ProductVariant> productVariants = productVariantService.criteriaSearch(productVariantSearchCriteria,pageable);
        Page<ProductVariantResponse> productVariantResponses = productVariants.map(productVariantMapper::productVariantToProductVariantResponse);
        return ResponseEntity.ok().body(productVariantResponses);
    }

    @GetMapping("/findByProductStockType")
    public ResponseEntity<List<ProductVariantResponse>> findByProductStockType(@RequestParam ProductStockType stockType) {
        List<ProductVariant> productVariants  = productVariantService.findByProductStockType(stockType);
        List<ProductVariantResponse> productVariantResponses = productVariants.stream()
                .map(productVariantMapper::productVariantToProductVariantResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok().body(productVariantResponses);
    }
}
