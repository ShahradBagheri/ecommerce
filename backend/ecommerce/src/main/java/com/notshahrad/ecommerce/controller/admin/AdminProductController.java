package com.notshahrad.ecommerce.controller.admin;

import com.notshahrad.ecommerce.dto.product.ProductMapper;
import com.notshahrad.ecommerce.dto.product.ProductResponse;
import com.notshahrad.ecommerce.dto.product.SaveProductRequest;
import com.notshahrad.ecommerce.dto.product.UpdateProductRequest;
import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.enums.ProductStockType;
import com.notshahrad.ecommerce.util.FileStorageService;
import com.notshahrad.ecommerce.service.ProductService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

@RestController
@PreAuthorize("hasRole('ADMIN')")
@RequestMapping("/admin/product")
public class AdminProductController {

    private final ProductService productService;
    private final ProductMapper productMapper;
    private final FileStorageService fileStorageService;
    private final AdminDelete adminDelete;

    @Autowired
    public AdminProductController(ProductService productService,
                                  ProductMapper productMapper,
                                  FileStorageService fileStorageService, AdminDelete adminDelete) {
        this.adminDelete = adminDelete;
        this.productService = productService;
        this.productMapper = productMapper;
        this.fileStorageService = fileStorageService;
    }

    @PostMapping("/save")
    public ResponseEntity<ProductResponse> saveProduct(
            @RequestParam String name,
            @RequestParam String description,
            @RequestParam Long baseUnitId,
            @RequestParam Long subCategoryId,
            @RequestParam ProductStockType productStockType,
            @RequestParam(required = false) MultipartFile image,
            @RequestParam Long priority,
            @RequestParam(required = false) Long brandId,
            @RequestParam(defaultValue = "false") boolean descriptionFormatted) throws IOException {

        String imageUrl = null;
        if (image != null && !image.isEmpty()) {
            imageUrl = fileStorageService.saveFile(image);
        }

        SaveProductRequest request = new SaveProductRequest(name, description, imageUrl, baseUnitId, subCategoryId, productStockType, priority);
        Product product = productMapper.saveProductRequestToProduct(request);
        configureProduct(product, brandId, descriptionFormatted);
        Product saved = productService.save(product);
        ProductResponse productResponse = productMapper.productToProductResponse(saved);
        return ResponseEntity.ok().body(productResponse);
    }

    @PutMapping("/{id}/image")
    public String replaceImage(@PathVariable Long id, @RequestParam String expectedUrl,
                               @RequestParam MultipartFile image) throws IOException {
        return productService.replaceImage(id, expectedUrl, image);
    }

    @PutMapping("/update")
    public ResponseEntity<ProductResponse> updateProduct(
            @RequestParam Long id,
            @RequestParam String name,
            @RequestParam String description,
            @RequestParam Long baseUnitId,
            @RequestParam Long subCategoryId,
            @RequestParam ProductStockType productStockType,
            @RequestParam(required = false) MultipartFile image,
            @RequestParam Long priority,
            @RequestParam(required = false) Long brandId,
            @RequestParam(defaultValue = "false") boolean descriptionFormatted) throws IOException {

        String imageUrl = null;
        if (image != null && !image.isEmpty()) {
            imageUrl = fileStorageService.saveFile(image);
        }

        UpdateProductRequest request = new UpdateProductRequest(id, name, description, imageUrl, baseUnitId, subCategoryId, productStockType,priority);
        Product product = productMapper.updateProductRequestToProduct(request);
        configureProduct(product, brandId, descriptionFormatted);
        Product updated = productService.update(product);
        ProductResponse productResponse = productMapper.productToProductResponse(updated);
        return ResponseEntity.ok().body(productResponse);
    }

    private void configureProduct(Product product, Long brandId, boolean formatted) {
        product.setDescriptionFormatted(formatted);
        if (brandId != null) {
            var brand = new com.notshahrad.ecommerce.entity.Brand();
            brand.setId(brandId);
            product.setBrand(brand);
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProduct(@PathVariable Long id){
        adminDelete.run(AdminDelete.RecordType.PRODUCT, id, () -> productService.deleteById(id));
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }
}
