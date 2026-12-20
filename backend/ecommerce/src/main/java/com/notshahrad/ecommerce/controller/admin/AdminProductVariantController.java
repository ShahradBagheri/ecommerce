package com.notshahrad.ecommerce.controller.admin;

import com.notshahrad.ecommerce.dto.productvariant.ProductVariantMapper;
import com.notshahrad.ecommerce.dto.productvariant.ProductVariantResponse;
import com.notshahrad.ecommerce.dto.productvariant.SaveProductVariantRequest;
import com.notshahrad.ecommerce.dto.productvariant.UpdateProductVariantRequest;
import com.notshahrad.ecommerce.service.ProductVariantService;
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
@RequestMapping("/admin/product-variant")
public class AdminProductVariantController {

    private final ProductVariantService productVariantService;
    private final ProductVariantMapper productVariantMapper;
    private final AdminDelete adminDelete;

    @Autowired
    public AdminProductVariantController(ProductVariantService productVariantService,
                                         ProductVariantMapper productVariantMapper, AdminDelete adminDelete) {
        this.adminDelete = adminDelete;
        this.productVariantService = productVariantService;
        this.productVariantMapper = productVariantMapper;
    }

    @PostMapping("/save")
    public ResponseEntity<ProductVariantResponse> saveProductVariant(@RequestBody SaveProductVariantRequest request) {
        var productVariant = productVariantMapper.saveProductVariantRequestToProductVariant(request);
        var result = productVariantService.save(productVariant);
        return ResponseEntity.ok().body(productVariantMapper.productVariantToProductVariantResponse(result));
    }

    @PutMapping("/update")
    public ResponseEntity<ProductVariantResponse> updateProductVariant(@RequestBody UpdateProductVariantRequest request) {
        var productVariant = productVariantMapper.updateProductVariantRequestToProductVariant(request);
        var result = productVariantService.update(productVariant);
        return ResponseEntity.ok().body(productVariantMapper.productVariantToProductVariantResponse(result));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProductVariant(@PathVariable Long id) {
        adminDelete.run(AdminDelete.RecordType.VARIANT, id, () -> productVariantService.deleteById(id));
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }
}
