package com.notshahrad.ecommerce.controller;

import com.notshahrad.ecommerce.dto.category.CategoryMapper;
import com.notshahrad.ecommerce.dto.category.CategoryResponse;
import com.notshahrad.ecommerce.entity.Category;
import com.notshahrad.ecommerce.service.CategoryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/category")
public class CategoryController {

    private final CategoryService categoryService;
    private final CategoryMapper categoryMapper;

    @Autowired
    public CategoryController(CategoryService categoryService,
                              CategoryMapper categoryMapper) {
        this.categoryService = categoryService;
        this.categoryMapper = categoryMapper;
    }

    @GetMapping("/all")
    public ResponseEntity<List<CategoryResponse>> loadAll(){
        List<CategoryResponse> categoryResponses = categoryService.findAllByPriorityAsc().stream()
                .map(categoryMapper::categoryToCategoryResponse)
                .collect(Collectors.toList());
        return  ResponseEntity.ok().body(categoryResponses);
    }

    @GetMapping("/{id}")
    public ResponseEntity<CategoryResponse> loadById(@PathVariable Long id){
        Category category = categoryService.findById(id).orElseThrow();
        CategoryResponse categoryResponse = categoryMapper.categoryToCategoryResponse(category);
        return ResponseEntity.ok().body(categoryResponse);
    }
}
