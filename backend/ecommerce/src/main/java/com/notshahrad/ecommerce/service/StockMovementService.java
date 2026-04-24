package com.notshahrad.ecommerce.service;

import com.notshahrad.ecommerce.base.BaseService;
import com.notshahrad.ecommerce.dto.stockmovement.SaveStockMovementRequest;
import com.notshahrad.ecommerce.dto.stockmovement.StockMovementResponse;
import com.notshahrad.ecommerce.dto.stockmovement.StockMovementSearchCriteria;
import com.notshahrad.ecommerce.dto.stockmovement.UpdateStockMovementRequest;
import com.notshahrad.ecommerce.entity.StockMovement;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface StockMovementService extends BaseService<StockMovement, Long> {
    StockMovement save(StockMovement stockMovement);

    StockMovement update(StockMovement stockMovement);

    Page<StockMovement> criteriaSearch(StockMovementSearchCriteria stockMovementSearchCriteria, Pageable pageable);
}
