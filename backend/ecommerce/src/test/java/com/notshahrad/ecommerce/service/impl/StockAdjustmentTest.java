package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.entity.MovementType;
import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.entity.ProductStock;
import com.notshahrad.ecommerce.entity.StockMovement;
import com.notshahrad.ecommerce.enums.MovementDirection;
import com.notshahrad.ecommerce.enums.ProductStockType;
import com.notshahrad.ecommerce.repository.MovementTypeRepository;
import com.notshahrad.ecommerce.repository.ProductRepository;
import com.notshahrad.ecommerce.repository.ProductStockRepository;
import com.notshahrad.ecommerce.repository.StockMovementRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.doThrow;

@DataJpaTest(showSql = false, properties = {
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
@Import({ProductStockServiceImpl.class, StockMovementServiceImpl.class})
@Transactional(propagation = Propagation.NOT_SUPPORTED)
class StockAdjustmentTest {
    @Autowired ProductStockServiceImpl adjustments;
    @Autowired StockMovementServiceImpl movements;
    @Autowired ProductStockRepository stocks;
    @Autowired ProductRepository products;
    @Autowired MovementTypeRepository types;
    @Autowired com.notshahrad.ecommerce.repository.StoreSettingsRepository settings;
    @Autowired TransactionTemplate transactions;
    @MockitoSpyBean StockMovementRepository records;

    @Test
    @Transactional
    void onlyEnabledStoresCanOverdrawStock() {
        ProductStock stock = createStock();
        BigDecimal withdrawal = new BigDecimal("12");
        assertThatThrownBy(() -> adjustments.decreaseStock(stock, withdrawal)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void disablingNegativeStockAllowsRepaymentButBlocksFurtherWithdrawal() {
        ProductStock stock = createStock();
        var policy = new com.notshahrad.ecommerce.entity.StoreSettings();
        policy.setAllowNegativeStock(true);
        settings.saveAndFlush(policy);
        try {
            assertThat(adjustments.decreaseStock(stock, new BigDecimal("12")).getQuantity()).isEqualByComparingTo("-2");
            policy.setAllowNegativeStock(false);
            settings.saveAndFlush(policy);
            assertThatThrownBy(() -> adjustments.decreaseStock(stock, BigDecimal.ONE)).isInstanceOf(IllegalArgumentException.class);
            assertThat(adjustments.increaseStock(stock, BigDecimal.ONE).getQuantity()).isEqualByComparingTo("-1");
        } finally {
            settings.deleteById(policy.getId());
        }
    }

    @Test
    void simultaneousChangesUseTheLatestBalance() throws Exception {
        ProductStock stock = createStock();
        var bothRead = new CyclicBarrier(2);
        var pool = Executors.newFixedThreadPool(2);
        try {
            var addition = pool.submit(() -> adjustAfterRead(stock.getId(), bothRead, true));
            var subtraction = pool.submit(() -> adjustAfterRead(stock.getId(), bothRead, false));
            addition.get(15, TimeUnit.SECONDS);
            subtraction.get(15, TimeUnit.SECONDS);
            assertThat(stocks.findById(stock.getId()).orElseThrow().getQuantity()).isEqualByComparingTo("12.25");
        } finally {
            pool.shutdownNow();
        }
    }

    private void adjustAfterRead(Long id, CyclicBarrier bothRead, boolean increase) {
        transactions.executeWithoutResult(status -> {
            ProductStock snapshot = stocks.findById(id).orElseThrow();
            try {
                bothRead.await(10, TimeUnit.SECONDS);
            } catch (Exception ex) {
                throw new AssertionError(ex);
            }
            if (increase) adjustments.increaseStock(snapshot, new BigDecimal("5.50"));
            else adjustments.decreaseStock(snapshot, new BigDecimal("3.25"));
        });
    }

    @Test
    void failedMovementInsertRollsBackOnlyItsAdjustment() {
        ProductStock stock = createStock();
        MovementType type = new MovementType();
        type.setMovementDirection(MovementDirection.POSITIVE);
        types.save(type);
        StockMovement delivery = movement(stock.getProduct(), type);
        movements.save(delivery);
        StockMovement failed = movement(stock.getProduct(), type);
        doThrow(new IllegalStateException("Insert failed")).when(records).save(org.mockito.ArgumentMatchers.same(failed));
        assertThatThrownBy(() -> movements.save(failed)).hasMessage("Insert failed");
        assertThat(records.findById(delivery.getId())).isPresent();
        assertThat(stocks.findById(stock.getId()).orElseThrow().getQuantity()).isEqualByComparingTo("15");
    }

    private ProductStock createStock() {
        Product product = new Product();
        product.setProductStockType(ProductStockType.SHARED);
        products.save(product);
        ProductStock stock = new ProductStock();
        stock.setProduct(product);
        stock.setQuantity(BigDecimal.TEN);
        return stocks.save(stock);
    }

    private StockMovement movement(Product product, MovementType type) {
        StockMovement movement = new StockMovement();
        movement.setProduct(product);
        movement.setMovementType(type);
        movement.setMoveAmount(BigDecimal.valueOf(5));
        return movement;
    }
}
