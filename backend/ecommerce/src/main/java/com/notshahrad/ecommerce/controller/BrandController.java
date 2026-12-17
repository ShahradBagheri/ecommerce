package com.notshahrad.ecommerce.controller;

import com.notshahrad.ecommerce.dto.brand.BrandResponse;
import com.notshahrad.ecommerce.service.impl.BrandService;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/brand")
public class BrandController {
    private final BrandService brands;
    public BrandController(BrandService brands) { this.brands = brands; }

    @GetMapping("/all")
    public List<BrandResponse> all() {
        return brands.findAll().stream().map(BrandResponse::from).toList();
    }
}
