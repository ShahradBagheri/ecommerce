package com.notshahrad.ecommerce.controller;

import com.notshahrad.ecommerce.dto.product.*;
import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.enums.ProductSortType;
import com.notshahrad.ecommerce.enums.ProductStockType;
import com.notshahrad.ecommerce.service.ProductService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/product")
public class ProductController {

    private final ProductService productService;
    private final ProductMapper productMapper;

    @Autowired
    public ProductController(ProductService productService,
                             ProductMapper productMapper) {
        this.productService = productService;
        this.productMapper = productMapper;
    }

    @GetMapping("/all")
    public ResponseEntity<List<ProductResponse>> loadAll() {
        List<ProductResponse> productResponses = productService.findAll().stream()
                .map(productMapper::productToProductResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok().body(productResponses);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProductResponse> loadById(@PathVariable Long id) {
        Product product = productService.findById(id).orElseThrow();
        ProductResponse productResponse = productMapper.productToProductResponse(product);
        return ResponseEntity.ok().body(productResponse);
    }

    @GetMapping("/search")
    public ResponseEntity<Page<ProductResponse>> search(ProductSearchCriteria productSearchCriteria,
                                                        Pageable pageable) {
        Page<Product> products = productService.criteriaSearch(productSearchCriteria,pageable);
        Page<ProductResponse> productResponses = products.map(productMapper::productToProductResponse);
        return ResponseEntity.ok().body(productResponses);
    }

    @GetMapping("/findByType")
    public ResponseEntity<List<ProductResponse>> findByType(@RequestParam ProductStockType stockType) {
        List<Product> products  = productService.findByType(stockType);
        List<ProductResponse> productResponses = products.stream()
                .map(productMapper::productToProductResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok().body(productResponses);
    }

    @GetMapping("/card")
    public ResponseEntity<Page<ProductCard>> getProductCards(ProductCardFilter productCardFilter,
                                                             Pageable pageable) {
        Page<ProductCard> products = productService.findCardByFilter(productCardFilter,pageable);
        return ResponseEntity.ok().body(products);
    }

    @GetMapping("/card/new")
    public ResponseEntity<Page<ProductCard>> findNewProductCards(Pageable pageable) {
        ProductCardFilter productCardFilter = new ProductCardFilter(null, null, null, ProductSortType.NEW);
        Page<ProductCard> products = productService.findCardByFilter(productCardFilter,pageable);
        return ResponseEntity.ok().body(products);
    }

    @GetMapping("/card/topSellers")
    public ResponseEntity<Page<ProductCard>> findTopSellers(Pageable pageable) {
        ProductCardFilter productCardFilter = new ProductCardFilter(null, null, null, ProductSortType.TOP_SELLERS, null, null, true);
        Page<ProductCard> products = productService.findCardByFilter(productCardFilter,pageable);
        return ResponseEntity.ok().body(products);
    }

    @GetMapping("/card/related/{id}")
    public ResponseEntity<Page<ProductCard>> related(@PathVariable Long id, Pageable pageable) {
        Product product = productService.findById(id).orElseThrow();
        if (product.getSubcategory() == null) return ResponseEntity.ok(Page.empty(pageable));
        return ResponseEntity.ok(productService.findCardByFilter(
                new ProductCardFilter(null, product.getSubcategory().getId(), null, null, null, id, false), pageable));
    }

    @GetMapping("/details/{id}")
    public ResponseEntity<ProductDetailsResponse> loadDetailsById(@PathVariable Long id) {
        Product product = productService.findById(id).orElseThrow();
        ProductDetailsResponse productDetailsResponse = productMapper.productToProductDetailResponse(product);
        return ResponseEntity.ok().body(productDetailsResponse);
    }

}
