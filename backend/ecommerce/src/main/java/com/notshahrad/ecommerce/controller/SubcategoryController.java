package com.notshahrad.ecommerce.controller;

import com.notshahrad.ecommerce.dto.subcategory.SubcategoryMapper;
import com.notshahrad.ecommerce.dto.subcategory.SubcategoryResponse;
import com.notshahrad.ecommerce.entity.Subcategory;
import com.notshahrad.ecommerce.service.SubcategoryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/subcategory")
public class SubcategoryController {

    private final SubcategoryService subcategoryService;
    private final SubcategoryMapper subcategoryMapper;

    @Autowired
    public SubcategoryController(SubcategoryService subcategoryService,
                              SubcategoryMapper subcategoryMapper) {
        this.subcategoryService = subcategoryService;
        this.subcategoryMapper = subcategoryMapper;
    }

    @GetMapping("/all")
    public ResponseEntity<List<SubcategoryResponse>> loadAll(){
        List<SubcategoryResponse> subcategoryResponses = subcategoryService.findAllByPriorityAsc().stream()
                .map(subcategoryMapper::subcategoryToSubcategoryResponse)
                .collect(Collectors.toList());
        return  ResponseEntity.ok().body(subcategoryResponses);
    }

    @GetMapping("/{id}")
    public ResponseEntity<SubcategoryResponse> loadById(@PathVariable Long id){
        Subcategory subcategory = subcategoryService.findById(id).orElseThrow();
        SubcategoryResponse subcategoryResponse = subcategoryMapper.subcategoryToSubcategoryResponse(subcategory);
        return ResponseEntity.ok().body(subcategoryResponse);
    }
}
