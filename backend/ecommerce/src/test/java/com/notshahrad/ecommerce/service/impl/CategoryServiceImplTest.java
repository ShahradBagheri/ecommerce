package com.notshahrad.ecommerce.service.impl;

import com.notshahrad.ecommerce.dto.category.CategoryMapper;
import com.notshahrad.ecommerce.entity.Category;
import com.notshahrad.ecommerce.repository.CategoryRepository;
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
class CategoryServiceImplTest {

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private CategoryMapper categoryMapper;

    private CategoryServiceImpl categoryService;

    @BeforeEach
    void setUp() {
        categoryService = new CategoryServiceImpl(categoryRepository, categoryMapper);
    }

    @Test
    void saveDelegatesToRepository() {
        Category category = new Category();
        Category saved = new Category();
        when(categoryRepository.save(category)).thenReturn(saved);

        Category result = categoryService.save(category);

        assertEquals(saved, result);
        verify(categoryRepository).save(category);
    }

    @Test
    void updateRequiresCategoryId() {
        Category category = new Category();

        assertThrows(IllegalArgumentException.class, () -> categoryService.update(category));
    }

    @Test
    void updateThrowsWhenCategoryDoesNotExist() {
        Category category = new Category();
        category.setId(1L);
        when(categoryRepository.findById(1L)).thenReturn(java.util.Optional.empty());

        assertThrows(IllegalArgumentException.class, () -> categoryService.update(category));
    }

    @Test
    void updateSavesExistingCategory() {
        Category category = new Category();
        category.setId(1L);
        when(categoryRepository.findById(1L)).thenReturn(java.util.Optional.of(new Category()));
        when(categoryRepository.save(category)).thenReturn(category);

        Category result = categoryService.update(category);

        assertEquals(category, result);
        verify(categoryRepository).save(category);
    }

    @Test
    void findAllByPriorityAscDelegatesToRepository() {
        List<Category> categories = List.of(new Category());
        when(categoryRepository.findAllByOrderByPriorityAsc()).thenReturn(categories);

        List<Category> result = categoryService.findAllByPriorityAsc();

        assertEquals(categories, result);
    }
}
