package com.notshahrad.ecommerce.controller.admin;

import com.notshahrad.ecommerce.dto.productprice.ProductPriceMapper;
import com.notshahrad.ecommerce.dto.productprice.ProductPriceResponse;
import com.notshahrad.ecommerce.dto.productprice.SaveProductPriceRequest;
import com.notshahrad.ecommerce.dto.productprice.UpdateProductPriceRequest;
import com.notshahrad.ecommerce.service.ProductPriceService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@PreAuthorize("hasRole('ADMIN')")
@RequestMapping("/admin/product-price")
public class AdminProductPriceController {

    private final ProductPriceService productPriceService;
    private final ProductPriceMapper productPriceMapper;

    @Autowired
    public AdminProductPriceController(ProductPriceService productPriceService,
                                       ProductPriceMapper productPriceMapper) {
        this.productPriceService = productPriceService;
        this.productPriceMapper = productPriceMapper;
    }

    @PostMapping("/save")
    public ResponseEntity<ProductPriceResponse> saveProductPrice(@RequestBody SaveProductPriceRequest request) {
        var productPrice = productPriceMapper.saveProductPriceRequestToProductPrice(request);
        var result = productPriceService.save(productPrice);
        return ResponseEntity.ok().body(productPriceMapper.productPriceToProductPriceResponse(result));
    }

    @PutMapping("/update")
    public ResponseEntity<ProductPriceResponse> updateProductPrice(@RequestBody UpdateProductPriceRequest request) {
        var productPrice = productPriceMapper.updateProductPriceRequestToProductPrice(request);
        var result = productPriceService.update(productPrice);
        return ResponseEntity.ok().body(productPriceMapper.productPriceToProductPriceResponse(result));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProductPrice(@PathVariable Long id) {
        productPriceService.deleteById(id);
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }
}
