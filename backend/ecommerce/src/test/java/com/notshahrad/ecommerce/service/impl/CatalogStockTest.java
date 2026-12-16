package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.entity.*;
import com.notshahrad.ecommerce.enums.ProductStockType;
import com.notshahrad.ecommerce.repository.ProductRepository;
import com.notshahrad.ecommerce.dto.product.ProductMapper;
import com.notshahrad.ecommerce.service.ProductVariantService;
import com.notshahrad.ecommerce.service.SubcategoryService;
import com.notshahrad.ecommerce.service.UnitService;
import com.notshahrad.ecommerce.util.FileStorageService;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@DataJpaTest(showSql = false, properties = {
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
@Import({ProductStockServiceImpl.class, ProductServiceImpl.class})
class CatalogStockTest {
    @Autowired EntityManager em;
    @Autowired ProductStockServiceImpl stocks;
    @Autowired ProductRepository products;
    @Autowired ProductServiceImpl productService;
    @MockitoBean SubcategoryService subcategories;
    @MockitoBean UnitService units;
    @MockitoBean ProductMapper mapper;
    @MockitoBean FileStorageService files;
    @MockitoBean ProductVariantService variantService;

    @Test
    void catalogSelectsAvailableVariantAndModeChangesPreserveBaseUnits() {
        Category category = new Category();
        em.persist(category);
        Subcategory subcategory = new Subcategory();
        subcategory.setCategory(category);
        em.persist(subcategory);
        Product product = new Product();
        Unit unit = new Unit();
        em.persist(unit);
        product.setBaseUnit(unit);
        product.setSubcategory(subcategory);
        product.setProductStockType(ProductStockType.VARIANT);
        em.persist(product);
        ProductVariant small = variant(product, 2, 1, 0);
        ProductVariant large = variant(product, 5, 3, 3);
        em.flush();
        em.clear();

        var page = products.findProductCard(null, PageRequest.of(0, 10));
        assertThat(page.getTotalElements()).isEqualTo(1);
        assertThat(page.getContent()).singleElement().satisfies(card -> {
            assertThat(card.hasStock()).isTrue();
            assertThat(card.basePrice()).isEqualByComparingTo("3");
        });

        when(units.findById(unit.getId())).thenReturn(Optional.of(em.find(Unit.class, unit.getId())));
        when(subcategories.findById(subcategory.getId()))
                .thenReturn(Optional.of(em.find(Subcategory.class, subcategory.getId())));
        product.setProductStockType(ProductStockType.SHARED);
        productService.update(product);
        em.flush();
        em.clear();
        assertThat(stocks.findByProduct(product.getId()).getQuantity()).isEqualByComparingTo("15");
        assertThat(stocks.findByProductVariant(large.getId())).isNull();
        assertThat(em.find(Product.class, product.getId()).getProductStockType()).isEqualTo(ProductStockType.SHARED);
        assertThat(products.findProductCard(null, PageRequest.of(0, 10)).getContent().get(0).hasStock()).isTrue();

        product.setProductStockType(ProductStockType.VARIANT);
        productService.update(product);
        em.flush();
        em.clear();
        assertThat(stocks.findByProduct(product.getId())).isNull();
        assertThat(em.find(Product.class, product.getId()).getProductStockType()).isEqualTo(ProductStockType.VARIANT);
        assertThat(stocks.findByProductVariant(small.getId()).getQuantity()).isEqualByComparingTo("7.50");
        assertThat(stocks.findByProductVariant(large.getId()).getQuantity()).isZero();
    }

    @Test
    void nonzeroSharedStockNeedsADestination() {
        Product product = new Product();
        product.setProductStockType(ProductStockType.SHARED);
        em.persist(product);
        stocks.createDefaultSharedStock(product);
        stocks.findByProduct(product.getId()).setQuantity(BigDecimal.TEN);
        assertThatThrownBy(() -> stocks.changeStockToVariant(product.getId()))
                .isInstanceOf(IllegalArgumentException.class);
        assertThat(stocks.findByProduct(product.getId()).getQuantity()).isEqualByComparingTo("10");
    }

    private ProductVariant variant(Product product, int size, int price, int quantity) {
        ProductVariant variant = new ProductVariant();
        variant.setProduct(product);
        variant.setBaseUnitAmount(BigDecimal.valueOf(size));
        em.persist(variant);
        ProductPrice current = new ProductPrice();
        current.setVariant(variant);
        current.setStartDate(LocalDate.now().minusDays(1));
        current.setBasePrice(BigDecimal.valueOf(price));
        em.persist(current);
        ProductStock stock = new ProductStock();
        stock.setProductVariant(variant);
        stock.setQuantity(BigDecimal.valueOf(quantity));
        em.persist(stock);
        return variant;
    }
}
