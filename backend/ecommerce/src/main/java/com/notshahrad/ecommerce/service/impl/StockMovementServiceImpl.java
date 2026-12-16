package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.base.BaseServiceImpl;
import com.notshahrad.ecommerce.dto.stockmovement.StockMovementMapper;
import com.notshahrad.ecommerce.dto.stockmovement.StockMovementSearchCriteria;
import com.notshahrad.ecommerce.entity.ProductStock;
import com.notshahrad.ecommerce.entity.StockMovement;
import com.notshahrad.ecommerce.repository.MovementTypeRepository;
import com.notshahrad.ecommerce.repository.ProductRepository;
import com.notshahrad.ecommerce.repository.ProductVariantRepository;
import com.notshahrad.ecommerce.repository.StockMovementRepository;
import com.notshahrad.ecommerce.service.ProductStockService;
import com.notshahrad.ecommerce.service.StockMovementService;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Service
public class StockMovementServiceImpl extends BaseServiceImpl<StockMovement, Long> implements StockMovementService {

    private final StockMovementRepository stockMovementRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository productVariantRepository;
    private final MovementTypeRepository movementTypeRepository;
    private final ProductStockService productStockService;

    @Autowired
    protected StockMovementServiceImpl(StockMovementRepository stockMovementRepository,
                                      ProductRepository productRepository,
                                      ProductVariantRepository productVariantRepository,
                                      MovementTypeRepository movementTypeRepository,
                                      ProductStockService productStockService) {
        super(stockMovementRepository);
        this.stockMovementRepository = stockMovementRepository;
        this.productRepository = productRepository;
        this.productVariantRepository = productVariantRepository;
        this.movementTypeRepository = movementTypeRepository;
        this.productStockService = productStockService;
    }

    @Override
    @Transactional
    public StockMovement save(StockMovement stockMovement) {
        boolean hasProduct = stockMovement.getProduct() != null && stockMovement.getProduct().getId() != null;
        boolean hasProductVariant = stockMovement.getVariant() != null && stockMovement.getVariant().getId() != null;

        if (!hasProduct && !hasProductVariant) {
            throw new IllegalArgumentException("Either Product or ProductVariant is required");
        }
        if (hasProduct && hasProductVariant) {
            throw new IllegalArgumentException("Only one of Product or ProductVariant can be specified, not both");
        }
        if (stockMovement.getMovementType() == null || stockMovement.getMovementType().getId() == null) {
            throw new IllegalArgumentException("MovementType is required");
        }

        ProductStock productStock = null;
        if (hasProduct) {
            var product = productRepository.findById(stockMovement.getProduct().getId())
                    .orElseThrow(() -> new IllegalArgumentException("Product not found"));
            stockMovement.setProduct(product);
            stockMovement.setVariant(null);
            productStock = productStockService.findByProduct(product.getId());
        } else {
            var productVariant = productVariantRepository.findById(stockMovement.getVariant().getId())
                    .orElseThrow(() -> new IllegalArgumentException("ProductVariant not found"));
            stockMovement.setVariant(productVariant);
            productStock = productStockService.findByProductVariant(productVariant.getId());
        }

        var movementType = movementTypeRepository.findById(stockMovement.getMovementType().getId())
                .orElseThrow(() -> new IllegalArgumentException("MovementType not found"));
        stockMovement.setMovementType(movementType);

        if(movementType.getMovementDirection().isAddition())
            productStockService.increaseStock(productStock,stockMovement.getMoveAmount());
        else if(movementType.getMovementDirection().isSubtraction())
            productStockService.decreaseStock(productStock,stockMovement.getMoveAmount());

        return stockMovementRepository.save(stockMovement);
    }

    @Override
    public StockMovement update(StockMovement stockMovement) {
        if (stockMovement.getId() == null) {
            throw new IllegalArgumentException("StockMovement id is required for update");
        }

        StockMovement existing = stockMovementRepository.findById(stockMovement.getId())
                .orElseThrow(() -> new IllegalArgumentException("StockMovement not found"));

        boolean hasProduct = stockMovement.getProduct() != null && stockMovement.getProduct().getId() != null;
        boolean hasProductVariant = stockMovement.getVariant() != null && stockMovement.getVariant().getId() != null;

        if (!hasProduct && !hasProductVariant) {
            throw new IllegalArgumentException("Either Product or ProductVariant is required");
        }
        if (hasProduct && hasProductVariant) {
            throw new IllegalArgumentException("Only one of Product or ProductVariant can be specified, not both");
        }
        if (stockMovement.getMovementType() == null || stockMovement.getMovementType().getId() == null) {
            throw new IllegalArgumentException("MovementType is required");
        }

        if (hasProduct) {
            existing.setProduct(productRepository.findById(stockMovement.getProduct().getId())
                    .orElseThrow(() -> new IllegalArgumentException("Product not found")));
            existing.setVariant(null);
        } else {
            var productVariant = productVariantRepository.findById(stockMovement.getVariant().getId())
                    .orElseThrow(() -> new IllegalArgumentException("ProductVariant not found"));
            existing.setVariant(productVariant);
        }

        existing.setMovementType(movementTypeRepository.findById(stockMovement.getMovementType().getId())
                .orElseThrow(() -> new IllegalArgumentException("MovementType not found")));

        existing.setMoveAmount(stockMovement.getMoveAmount());

        return stockMovementRepository.save(existing);
    }

    @Override
    public Page<StockMovement> criteriaSearch(StockMovementSearchCriteria stockMovementSearchCriteria, Pageable pageable) {
        Specification<StockMovement> specification = (root, criteriaQuery, criteriaBuilder) -> {
            List<Predicate> predicates = new ArrayList<>();
            Join<StockMovement, ?> productJoin = root.join("product", JoinType.LEFT);
            Join<StockMovement, ?> variantJoin = root.join("variant", JoinType.LEFT);
            Join<StockMovement, ?> movementTypeJoin = root.join("movementType", JoinType.LEFT);

            if (stockMovementSearchCriteria.productId() != null && stockMovementSearchCriteria.productId() > 0)
                predicates.add(criteriaBuilder.equal(productJoin.get("id"), stockMovementSearchCriteria.productId()));
            if (stockMovementSearchCriteria.productName() != null && !stockMovementSearchCriteria.productName().isEmpty())
                predicates.add(criteriaBuilder.like(criteriaBuilder.lower(productJoin.get("name")), "%" + stockMovementSearchCriteria.productName().toLowerCase() + "%"));
            if (stockMovementSearchCriteria.productVariantId() != null && stockMovementSearchCriteria.productVariantId() > 0)
                predicates.add(criteriaBuilder.equal(variantJoin.get("id"), stockMovementSearchCriteria.productVariantId()));
            if (stockMovementSearchCriteria.productVariantName() != null && !stockMovementSearchCriteria.productVariantName().isEmpty())
                predicates.add(criteriaBuilder.like(criteriaBuilder.lower(variantJoin.get("name")), "%" + stockMovementSearchCriteria.productVariantName().toLowerCase() + "%"));
            if (stockMovementSearchCriteria.movementTypeId() != null && stockMovementSearchCriteria.movementTypeId() > 0)
                predicates.add(criteriaBuilder.equal(movementTypeJoin.get("id"), stockMovementSearchCriteria.movementTypeId()));
            return criteriaBuilder.and(predicates.toArray(new Predicate[0]));
        };
        return stockMovementRepository.findAll(specification, pageable);
    }
}
