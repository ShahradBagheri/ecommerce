package com.notshahrad.ecommerce.controller.admin;

import com.notshahrad.ecommerce.dto.subcategory.SaveSubcategoryRequest;
import com.notshahrad.ecommerce.dto.subcategory.SubcategoryMapper;
import com.notshahrad.ecommerce.dto.subcategory.SubcategoryResponse;
import com.notshahrad.ecommerce.dto.subcategory.UpdateSubcategoryRequest;
import com.notshahrad.ecommerce.service.SubcategoryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@PreAuthorize("hasRole('ADMIN')")
@RequestMapping("/admin/subcategory")
public class AdminSubcategoryController {

    private final SubcategoryService subcategoryService;
    private final SubcategoryMapper subcategoryMapper;
    private final AdminDelete adminDelete;

    @Autowired
    public AdminSubcategoryController(SubcategoryService subCategoryService,
                                      SubcategoryMapper subcategoryMapper, AdminDelete adminDelete) {
        this.adminDelete = adminDelete;
        this.subcategoryService = subCategoryService;
        this.subcategoryMapper = subcategoryMapper;
    }

    @PostMapping("/save")
    public ResponseEntity<SubcategoryResponse> saveSubcategory(@RequestBody SaveSubcategoryRequest request){
        var subcategory = subcategoryService.save(subcategoryMapper.saveSubcategoryRequestToSubcategory(request));
        return ResponseEntity.ok().body(subcategoryMapper.subcategoryToSubcategoryResponse(subcategory));
    }

    @PutMapping("/update")
    public ResponseEntity<SubcategoryResponse> updateSubcategory(@RequestBody UpdateSubcategoryRequest request){
        var subcategory = subcategoryService.update(subcategoryMapper.updateSubcategoryRequestToSubcategory(request));
        return ResponseEntity.ok().body(subcategoryMapper.subcategoryToSubcategoryResponse(subcategory));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSubcategory(@PathVariable Long id){
        adminDelete.run(AdminDelete.RecordType.SUBCATEGORY, id, () -> subcategoryService.deleteById(id));
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }
}
