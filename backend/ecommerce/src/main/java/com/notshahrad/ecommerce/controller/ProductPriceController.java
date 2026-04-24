package com.notshahrad.ecommerce.controller;

import com.notshahrad.ecommerce.dto.productprice.ProductPriceMapper;
import com.notshahrad.ecommerce.dto.productprice.ProductPriceResponse;
import com.notshahrad.ecommerce.dto.productprice.ProductPriceSearchCriteria;
import com.notshahrad.ecommerce.entity.ProductPrice;
import com.notshahrad.ecommerce.service.ProductPriceService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/product-price")
public class ProductPriceController {

    private final ProductPriceService productPriceService;
    private final ProductPriceMapper productPriceMapper;

    @Autowired
    public ProductPriceController(ProductPriceService productPriceService,
                                  ProductPriceMapper productPriceMapper) {
        this.productPriceService = productPriceService;
        this.productPriceMapper = productPriceMapper;
    }

    @GetMapping("/all")
    public ResponseEntity<List<ProductPriceResponse>> loadAll() {
        List<ProductPriceResponse> productPriceResponses = productPriceService.findAll().stream()
                .map(productPriceMapper::productPriceToProductPriceResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok().body(productPriceResponses);
    }

    @GetMapping("/search")
    public ResponseEntity<Page<ProductPriceResponse>> search(@ModelAttribute ProductPriceSearchCriteria productPriceSearchCriteria,
                                                            Pageable pageable) {
        Page<ProductPrice> productPrices = productPriceService.criteriaSearch(productPriceSearchCriteria, pageable);
        Page<ProductPriceResponse> productPriceResponses = productPrices.map(productPriceMapper::productPriceToProductPriceResponse);
        return ResponseEntity.ok().body(productPriceResponses);
    }

    @GetMapping(path = "/{id:[0-9]+}")
    public ResponseEntity<ProductPriceResponse> loadById(@PathVariable Long id) {
        ProductPrice productPrice = productPriceService.findById(id).orElseThrow();
        ProductPriceResponse productPriceResponse = productPriceMapper.productPriceToProductPriceResponse(productPrice);
        return ResponseEntity.ok().body(productPriceResponse);
    }
}
