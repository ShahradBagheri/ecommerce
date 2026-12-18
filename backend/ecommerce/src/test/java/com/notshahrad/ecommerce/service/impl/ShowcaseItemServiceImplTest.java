package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.entity.Brand;
import com.notshahrad.ecommerce.repository.BrandRepository;
import com.notshahrad.ecommerce.dto.showcaseitem.ShowcaseItemSearchCriteria;
import com.notshahrad.ecommerce.entity.Category;
import com.notshahrad.ecommerce.entity.Product;
import com.notshahrad.ecommerce.entity.ShowcaseItem;
import com.notshahrad.ecommerce.entity.Subcategory;
import com.notshahrad.ecommerce.repository.CategoryRepository;
import com.notshahrad.ecommerce.repository.ProductRepository;
import com.notshahrad.ecommerce.repository.ShowcaseItemRepository;
import com.notshahrad.ecommerce.repository.SubcategoryRepository;
import com.notshahrad.ecommerce.util.FileStorageService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ShowcaseItemServiceImplTest {

    @Mock
    private ShowcaseItemRepository showcaseItemRepository;

    @Mock
    private BrandRepository brandRepository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private SubcategoryRepository subcategoryRepository;

    @Mock
    private FileStorageService fileStorageService;

    private ShowcaseItemServiceImpl showcaseItemService;

    @BeforeEach
    void setUp() {
        showcaseItemService = new ShowcaseItemServiceImpl(
                showcaseItemRepository,
                brandRepository,
                productRepository,
                categoryRepository,
                subcategoryRepository,
                fileStorageService
        );
    }

    @Test
    void saveRequiresDestination() {
        ShowcaseItem showcaseItem = new ShowcaseItem();

        assertThrows(IllegalArgumentException.class, () -> showcaseItemService.save(showcaseItem));
    }

    @Test
    void saveResolvesRelatedEntitiesAndSaves() {
        Product product = new Product();
        product.setId(10L);
        Category category = new Category();
        category.setId(20L);
        Subcategory subcategory = new Subcategory();
        subcategory.setId(30L);

        ShowcaseItem showcaseItem = new ShowcaseItem();
        showcaseItem.setProduct(product);
        showcaseItem.setCategory(category);
        showcaseItem.setSubcategory(subcategory);

        when(productRepository.findById(10L)).thenReturn(Optional.of(product));
        when(categoryRepository.findById(20L)).thenReturn(Optional.of(category));
        when(subcategoryRepository.findById(30L)).thenReturn(Optional.of(subcategory));
        when(showcaseItemRepository.save(showcaseItem)).thenReturn(showcaseItem);

        ShowcaseItem result = showcaseItemService.save(showcaseItem);

        assertEquals(showcaseItem, result);
        assertEquals(product, showcaseItem.getProduct());
        assertEquals(category, showcaseItem.getCategory());
        assertEquals(subcategory, showcaseItem.getSubcategory());
    }

    @Test
    void updateReplacesProductWithBrand() {
        ShowcaseItem existing = new ShowcaseItem();
        existing.setProduct(new Product());
        existing.setCategory(new Category());
        ShowcaseItem edit = new ShowcaseItem();
        edit.setId(3L);
        Brand brand = new Brand();
        brand.setId(4L);
        edit.setBrand(brand);
        when(showcaseItemRepository.findById(3L)).thenReturn(Optional.of(existing));
        when(brandRepository.findById(4L)).thenReturn(Optional.of(brand));

        showcaseItemService.update(edit);

        assertEquals(brand, existing.getBrand());
        assertEquals(null, existing.getProduct());
        assertEquals(null, existing.getCategory());
        verify(showcaseItemRepository).save(existing);
    }

    @Test
    void captionCanBeEditedOrClearedWithoutChangingDestination() {
        ShowcaseItem existing = new ShowcaseItem();
        existing.setSubcategoryIds(new Long[]{10L, 11L});
        when(showcaseItemRepository.findById(3L)).thenReturn(Optional.of(existing));
        ShowcaseItem edit = new ShowcaseItem();
        edit.setId(3L);
        edit.setCaption("  پرندگان  ");
        showcaseItemService.update(edit);
        assertEquals("پرندگان", existing.getCaption());
        edit.setCaption("");
        showcaseItemService.update(edit);
        assertEquals(null, existing.getCaption());
        assertEquals(2, existing.getSubcategoryIds().length);
    }

    @Test
    void criteriaSearchDelegatesToRepository() {
        ShowcaseItemSearchCriteria criteria = new ShowcaseItemSearchCriteria("Royal Canin", "phone", "gadgets", "accessories", true);
        Page<ShowcaseItem> page = new PageImpl<>(List.of(new ShowcaseItem()));
        when(showcaseItemRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(page);

        Page<ShowcaseItem> result = showcaseItemService.criteriaSearch(criteria, Pageable.unpaged());

        assertEquals(page, result);
        verify(showcaseItemRepository).findAll(any(Specification.class), any(Pageable.class));
    }
}
