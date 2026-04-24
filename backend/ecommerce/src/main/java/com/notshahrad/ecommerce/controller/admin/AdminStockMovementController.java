package com.notshahrad.ecommerce.controller.admin;

import com.notshahrad.ecommerce.dto.stockmovement.SaveStockMovementRequest;
import com.notshahrad.ecommerce.dto.stockmovement.StockMovementMapper;
import com.notshahrad.ecommerce.dto.stockmovement.StockMovementResponse;
import com.notshahrad.ecommerce.dto.stockmovement.UpdateStockMovementRequest;
import com.notshahrad.ecommerce.entity.MovementType;
import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.entity.ProductVariant;
import com.notshahrad.ecommerce.service.MovementTypeService;
import com.notshahrad.ecommerce.service.StockMovementService;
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
@RequestMapping("/admin/stock-movement")
public class AdminStockMovementController {

    private final StockMovementService stockMovementService;
    private final MovementTypeService movementTypeService;
    private final StockMovementMapper stockMovementMapper;

    @Autowired
    public AdminStockMovementController(StockMovementService stockMovementService,
                                        MovementTypeService movementTypeService,
                                        StockMovementMapper stockMovementMapper) {
        this.stockMovementService = stockMovementService;
        this.movementTypeService = movementTypeService;
        this.stockMovementMapper = stockMovementMapper;
    }

    @PostMapping("/save")
    public ResponseEntity<StockMovementResponse> saveStockMovement(@RequestBody SaveStockMovementRequest request) {
        var stockMovement = stockMovementMapper.saveStockMovementRequestToStockMovement(request);

        MovementType movementType = new MovementType();
        movementType.setId(request.movementTypeId());
        stockMovement.setMovementType(movementType);

        if (request.productId() != null && request.productId() > 0) {
            var product = new Product();
            product.setId(request.productId());
            stockMovement.setProduct(product);
        }
        if (request.productVariantId() != null && request.productVariantId() > 0) {
            var productVariant = new ProductVariant();
            productVariant.setId(request.productVariantId());
            stockMovement.setVariant(productVariant);
        }

        var result = stockMovementService.save(stockMovement);
        return ResponseEntity.ok().body(stockMovementMapper.stockMovementToStockMovementResponse(result));
    }

    @PutMapping("/update")
    public ResponseEntity<StockMovementResponse> updateStockMovement(@RequestBody UpdateStockMovementRequest request) {
        var stockMovement = stockMovementMapper.updateStockMovementRequestToStockMovement(request);

        // Set MovementType
        MovementType movementType = new MovementType();
        movementType.setId(request.movementTypeId());
        stockMovement.setMovementType(movementType);

        // Set Product or ProductVariant (only one should be provided)
        if (request.productId() != null && request.productId() > 0) {
            var product = new Product();
            product.setId(request.productId());
            stockMovement.setProduct(product);
        }
        if (request.productVariantId() != null && request.productVariantId() > 0) {
            var productVariant = new ProductVariant();
            productVariant.setId(request.productVariantId());
            stockMovement.setVariant(productVariant);
        }

        var result = stockMovementService.update(stockMovement);
        return ResponseEntity.ok().body(stockMovementMapper.stockMovementToStockMovementResponse(result));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteStockMovement(@PathVariable Long id) {
        stockMovementService.deleteById(id);
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }
}
