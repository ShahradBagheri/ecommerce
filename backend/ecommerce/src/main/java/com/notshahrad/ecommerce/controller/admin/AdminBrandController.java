package com.notshahrad.ecommerce.controller.admin;

import com.notshahrad.ecommerce.dto.brand.BrandResponse;
import com.notshahrad.ecommerce.service.impl.BrandService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;

@RestController
@PreAuthorize("hasRole('ADMIN')")
@RequestMapping("/admin/brand")
public class AdminBrandController {
    private final BrandService brands;
    private final AdminDelete adminDelete;

    public AdminBrandController(BrandService brands, AdminDelete adminDelete) {
        this.brands = brands;
        this.adminDelete = adminDelete;
    }

    @PostMapping("/save")
    public BrandResponse save(@RequestParam String name, @RequestParam Long priority,
                              @RequestParam MultipartFile image) throws IOException {
        return BrandResponse.from(brands.save(null, name, priority, image));
    }

    @PutMapping("/update")
    public BrandResponse update(@RequestParam Long id, @RequestParam String name, @RequestParam Long priority,
                                @RequestParam(required = false) MultipartFile image) throws IOException {
        return BrandResponse.from(brands.save(id, name, priority, image));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        adminDelete.run(AdminDelete.RecordType.BRAND, id, () -> brands.delete(id));
    }
}
