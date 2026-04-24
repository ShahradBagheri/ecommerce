package com.notshahrad.ecommerce.controller;

import com.notshahrad.ecommerce.dto.stockmovement.StockMovementMapper;
import com.notshahrad.ecommerce.dto.stockmovement.StockMovementResponse;
import com.notshahrad.ecommerce.dto.stockmovement.StockMovementSearchCriteria;
import com.notshahrad.ecommerce.entity.StockMovement;
import com.notshahrad.ecommerce.service.StockMovementService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/stock-movement")
public class StockMovementController {

    private final StockMovementService stockMovementService;
    private final StockMovementMapper stockMovementMapper;

    @Autowired
    public StockMovementController(StockMovementService stockMovementService,
                                   StockMovementMapper stockMovementMapper) {
        this.stockMovementService = stockMovementService;
        this.stockMovementMapper = stockMovementMapper;
    }

    @GetMapping("/all")
    public ResponseEntity<List<StockMovementResponse>> loadAll() {
        List<StockMovementResponse> stockMovementResponses = stockMovementService.findAll().stream()
                .map(stockMovementMapper::stockMovementToStockMovementResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok().body(stockMovementResponses);
    }

    @GetMapping("/search")
    public ResponseEntity<Page<StockMovementResponse>> search(@ModelAttribute StockMovementSearchCriteria stockMovementSearchCriteria,
                                                              Pageable pageable) {
        Page<StockMovement> stockMovements = stockMovementService.criteriaSearch(stockMovementSearchCriteria, pageable);
        Page<StockMovementResponse> stockMovementResponses = stockMovements.map(stockMovementMapper::stockMovementToStockMovementResponse);
        return ResponseEntity.ok().body(stockMovementResponses);
    }

    @GetMapping(path = "/{id:[0-9]+}")
    public ResponseEntity<StockMovementResponse> loadById(@PathVariable Long id) {
        StockMovement stockMovement = stockMovementService.findById(id).orElseThrow();
        StockMovementResponse stockMovementResponse = stockMovementMapper.stockMovementToStockMovementResponse(stockMovement);
        return ResponseEntity.ok().body(stockMovementResponse);
    }
}
