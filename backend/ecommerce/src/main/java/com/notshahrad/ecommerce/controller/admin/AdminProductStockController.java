package com.notshahrad.ecommerce.controller.admin;

import com.notshahrad.ecommerce.dto.productstock.*;
import com.notshahrad.ecommerce.service.ProductStockService;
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
@RequestMapping("/admin/product-stock")
public class AdminProductStockController {

    private final ProductStockService productStockService;
    private final ProductStockMapper productStockMapper;

    @Autowired
    public AdminProductStockController(ProductStockService productStockService,
                                       ProductStockMapper productStockMapper) {
        this.productStockService = productStockService;
        this.productStockMapper = productStockMapper;
    }

    @PostMapping("/save")
    public ResponseEntity<ProductStockResponse> saveProductStock(@RequestBody SaveProductStockRequest request) {
        var productStock = productStockMapper.saveProductStockRequestToProductStock(request);
        var result = productStockService.save(productStock);
        return ResponseEntity.ok().body(productStockMapper.productStockToProductStockResponse(result));
    }

    @PutMapping("/update")
    public ResponseEntity<ProductStockResponse> updateProductStock(@RequestBody UpdateProductStockRequest request) {
        var productStock = productStockMapper.updateProductStockRequestToProductStock(request);
        var result = productStockService.update(productStock);
        return ResponseEntity.ok().body(productStockMapper.productStockToProductStockResponse(result));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProductStock(@PathVariable Long id) {
        productStockService.deleteById(id);
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }

    @PutMapping("/increase")
    public ResponseEntity<ProductStockResponse> increaseProductStock(@RequestBody ChangeProductStockRequest request) {
        var productStock = productStockMapper.changeProductStockRequestToProductStock(request);
        var result = productStockService.increaseStock(productStock, request.amount());
        return ResponseEntity.ok().body(productStockMapper.productStockToProductStockResponse(result));
    }

    @PutMapping("/decrease")
    public ResponseEntity<ProductStockResponse> decreaseProductStock(@RequestBody ChangeProductStockRequest request) {
        var productStock = productStockMapper.changeProductStockRequestToProductStock(request);
        var result = productStockService.decreaseStock(productStock, request.amount());
        return ResponseEntity.ok().body(productStockMapper.productStockToProductStockResponse(result));
    }
}
