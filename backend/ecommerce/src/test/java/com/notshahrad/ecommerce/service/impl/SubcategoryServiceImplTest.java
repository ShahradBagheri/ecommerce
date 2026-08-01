package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.entity.Subcategory;
import com.notshahrad.ecommerce.repository.SubcategoryRepository;
import com.notshahrad.ecommerce.service.CategoryService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SubcategoryServiceImplTest {

    @Mock
    private SubcategoryRepository subcategoryRepository;

    @Mock
    private CategoryService categoryService;

    private SubcategoryServiceImpl subcategoryService;

    @BeforeEach
    void setUp() {
        subcategoryService = new SubcategoryServiceImpl(subcategoryRepository, categoryService, null);
    }

    @Test
    void saveDelegatesToRepository() {
        Subcategory subcategory = new Subcategory();
        when(subcategoryRepository.save(subcategory)).thenReturn(subcategory);

        Subcategory result = subcategoryService.save(subcategory);

        assertEquals(subcategory, result);
        verify(subcategoryRepository).save(subcategory);
    }

    @Test
    void updateRequiresId() {
        assertThrows(IllegalArgumentException.class, () -> subcategoryService.update(new Subcategory()));
    }

    @Test
    void findAllByPriorityAscDelegatesToRepository() {
        List<Subcategory> subcategories = List.of(new Subcategory());
        when(subcategoryRepository.findAllByOrderByPriorityAsc()).thenReturn(subcategories);

        List<Subcategory> result = subcategoryService.findAllByPriorityAsc();

        assertEquals(subcategories, result);
    }
}
