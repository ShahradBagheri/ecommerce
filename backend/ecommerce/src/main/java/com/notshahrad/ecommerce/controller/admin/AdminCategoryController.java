package com.notshahrad.ecommerce.controller.admin;

import com.notshahrad.ecommerce.dto.category.CategoryMapper;
import com.notshahrad.ecommerce.dto.category.CategoryResponse;
import com.notshahrad.ecommerce.dto.category.SaveCategoryRequest;
import com.notshahrad.ecommerce.dto.category.UpdateCategoryRequest;
import com.notshahrad.ecommerce.service.CategoryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@PreAuthorize("hasRole('ADMIN')")
@RequestMapping("/admin/category")
public class AdminCategoryController {

    private final CategoryService categoryService;
    private final CategoryMapper categoryMapper;
    private final AdminDelete adminDelete;

    @Autowired
    public AdminCategoryController(CategoryService categoryService, CategoryMapper categoryMapper, AdminDelete adminDelete) {
        this.adminDelete = adminDelete;
        this.categoryService = categoryService;
        this.categoryMapper = categoryMapper;
    }

    @PostMapping("/save")
    public ResponseEntity<CategoryResponse> saveCategory(@RequestBody SaveCategoryRequest request){
        var category = categoryService.save(categoryMapper.saveCategoryRequestToCategory(request));
        return ResponseEntity.ok().body(categoryMapper.categoryToCategoryResponse(category));
    }

    @PutMapping("/update")
    public ResponseEntity<CategoryResponse> updateCategory(@RequestBody UpdateCategoryRequest request){
        var category = categoryService.update(categoryMapper.updateCategoryRequestToCategory(request));
        return ResponseEntity.ok().body(categoryMapper.categoryToCategoryResponse(category));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteCategory(@PathVariable Long id){
        adminDelete.run(AdminDelete.RecordType.CATEGORY, id, () -> categoryService.deleteById(id));
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }
}
