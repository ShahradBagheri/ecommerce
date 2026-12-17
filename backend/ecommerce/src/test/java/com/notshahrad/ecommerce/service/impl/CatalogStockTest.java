package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.entity.*;
import com.notshahrad.ecommerce.enums.ProductStockType;
import com.notshahrad.ecommerce.repository.ProductRepository;
import com.notshahrad.ecommerce.dto.product.ProductMapper;
import com.notshahrad.ecommerce.dto.product.ProductCardFilter;
import com.notshahrad.ecommerce.dto.product.ProductCard;
import com.notshahrad.ecommerce.enums.ProductSortType;
import com.notshahrad.ecommerce.enums.OrderStatus;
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
import java.util.List;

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
    void assignsChangesAndRemovesBrandWhileSanitizingDescription() {
        Category category = new Category(); em.persist(category);
        Subcategory subcategory = new Subcategory(); subcategory.setCategory(category); em.persist(subcategory);
        Unit unit = new Unit(); em.persist(unit);
        Brand first = brand("first", 2);
        Brand second = brand("second", 1);
        when(units.findById(unit.getId())).thenReturn(Optional.of(unit));
        when(subcategories.findById(subcategory.getId())).thenReturn(Optional.of(subcategory));

        Product product = new Product(); product.setName("Food"); product.setBaseUnit(unit);
        product.setSubcategory(subcategory); product.setProductStockType(ProductStockType.VARIANT);
        product.setBrand(first); product.setDescriptionFormatted(true);
        product.setDescription("<b>Food</b><img src=x onerror=alert(1)>");
        Product saved = productService.save(product);
        assertThat(saved.getDescription()).isEqualTo("<b>Food</b>");
        assertThat(saved.getBrand().getId()).isEqualTo(first.getId());

        Product update = new Product(); update.setId(saved.getId()); update.setName("Food");
        update.setBaseUnit(unit); update.setSubcategory(subcategory); update.setProductStockType(ProductStockType.VARIANT);
        update.setDescription("Legacy description");
        assertThat(productService.update(update).getBrand().getId()).isEqualTo(first.getId());
        update.setBrand(second);
        assertThat(productService.update(update).getBrand().getId()).isEqualTo(second.getId());
        Brand none = new Brand(); none.setId(0L); update.setBrand(none);
        assertThat(productService.update(update).getBrand()).isNull();
    }

    @Test
    void ranksSoldProductsBeforePaginationAndFiltersMultipleBrands() {
        Category category = new Category(); em.persist(category);
        Subcategory subcategory = new Subcategory(); subcategory.setCategory(category); em.persist(subcategory);
        Brand first = brand("first", 2);
        Brand second = brand("second", 1);
        Product a = product(subcategory, first, "A");
        Product b = product(subcategory, second, "B");
        Product c = product(subcategory, null, "C");
        ProductVariant av = variant(a, 1, 1, 4);
        ProductVariant bv = variant(b, 1, 1, 4);
        ProductVariant cv = variant(c, 1, 1, 4);
        sale(av, 2, OrderStatus.CONFIRMED);
        sale(av, 50, OrderStatus.CANCELLED);
        sale(bv, 7, OrderStatus.DELIVERED);
        sale(cv, 100, OrderStatus.CANCELLED);
        em.flush(); em.clear();

        var best = new ProductCardFilter(null, subcategory.getId(), category.getId(), ProductSortType.TOP_SELLERS,
                List.of(first.getId(), second.getId()), null, true);
        var page = products.findProductCard(best, PageRequest.of(0, 1));
        assertThat(page.getTotalElements()).isEqualTo(2);
        assertThat(page.getContent()).extracting(ProductCard::productId).containsExactly(b.getId());
        assertThat(products.findProductCard(best, PageRequest.of(1, 1)).getContent())
                .extracting(ProductCard::productId).containsExactly(a.getId());
        var related = new ProductCardFilter(null, subcategory.getId(), null, null, null, a.getId(), false);
        assertThat(products.findProductCard(related, PageRequest.of(0, 10)).getContent())
                .extracting(ProductCard::productId).containsExactly(b.getId(), c.getId());
        var allBest = new ProductCardFilter(null, null, null, ProductSortType.TOP_SELLERS, null, null, true);
        assertThat(products.findProductCard(allBest, PageRequest.of(0, 10)).getContent())
                .extracting(ProductCard::productId).containsExactly(b.getId(), a.getId());
    }

    private Brand brand(String name, long priority) {
        Brand brand = new Brand(); brand.setName(name); brand.setNormalizedName(name);
        brand.setImageUrl("/uploads/logo.png"); brand.setPriority(priority); em.persist(brand); return brand;
    }

    private Product product(Subcategory subcategory, Brand brand, String name) {
        Product product = new Product(); product.setName(name); product.setSubcategory(subcategory);
        product.setBrand(brand); product.setProductStockType(ProductStockType.VARIANT); em.persist(product); return product;
    }

    private void sale(ProductVariant variant, long quantity, OrderStatus status) {
        Order order = new Order(); order.setStatus(status);
        OrderItem item = new OrderItem(); item.setOrder(order); item.setProductVariant(variant); item.setQuantity(quantity);
        order.getItems().add(item); em.persist(order);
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
